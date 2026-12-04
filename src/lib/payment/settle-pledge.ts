import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { recalculateCampaignAmount } from "@/lib/order-fulfillment";
import { onPledgeSuccess } from "@/lib/tax/on-pledge-success";
import { activateMembershipFromPledge } from "@/lib/membership";
import { deliverDigitalForInspection, isDigitalReward, isPhysicalReward } from "@/lib/payment/release-reward";

const GROUP_TRANSACTION_MS = 15_000;

export class CartSettlementConflict extends Error {
  constructor() {
    super("cart-settlement-conflict");
    this.name = "CartSettlementConflict";
  }
}

type SettleMeta = { transactionId?: string; reason?: string; userId?: string | null };

type ClaimPledge = {
  id: string;
  status: string;
  userId: string | null;
  rewardId: string | null;
  campaignId: string | null;
  fulfillmentType: string | null;
  chargeAmount: unknown;
  totalAmount: unknown;
  orderTotalAmount: unknown;
  amount: unknown;
  depositAmount: unknown;
  isCashOnDelivery: boolean;
  transactionId: string | null;
  accountingAmount?: unknown;
};

function rewardFlags(pledge: { rewardId: string | null; fulfillmentType: string | null }) {
  const holdsPhysical = Boolean(pledge.rewardId && isPhysicalReward(pledge.fulfillmentType));
  const holdsDigital = Boolean(pledge.rewardId && isDigitalReward(pledge.fulfillmentType));
  return { holdsPhysical, holdsDigital, holdsReward: holdsPhysical || holdsDigital };
}

/** Move one PENDING row to SUCCESS. Does not post the campaign ledger and does not call anything outside. */
export async function claimPledgePayment(tx: Prisma.TransactionClient, pledge: ClaimPledge, meta?: SettleMeta) {
  const paid = Number(pledge.chargeAmount || pledge.totalAmount);
  const { holdsPhysical, holdsReward } = rewardFlags(pledge);
  const updated = await tx.pledges.updateMany({
    where: { id: pledge.id, status: "PENDING" },
    data: {
      status: "SUCCESS",
      fulfillmentStatus: pledge.rewardId ? "PROCESSING" : "NOT_APPLICABLE",
      transactionId: meta?.transactionId || pledge.transactionId || undefined,
      paidAmount: holdsPhysical ? 0 : paid,
      remainingAmount: holdsPhysical ? paid : Math.max(0, Number(pledge.orderTotalAmount || pledge.totalAmount) - paid),
      accountingAmount: holdsReward ? 0 : (pledge.isCashOnDelivery ? Number(pledge.depositAmount) : Number(pledge.amount)),
      webhookProcessedAt: new Date(),
      receivedAt: holdsPhysical ? null : new Date(),
      updatedAt: new Date(),
    },
  });
  return updated.count === 1;
}

/** Work that runs after the row is SUCCESS and the transaction has committed. */
export async function finishPledgeSettlement(pledge: ClaimPledge, meta?: SettleMeta) {
  const { holdsPhysical, holdsDigital, holdsReward } = rewardFlags(pledge);
  await createAuditLog({
    userId: meta?.userId || pledge.userId,
    action: "UPDATE",
    entityType: "PLEDGE",
    entityId: pledge.id,
    oldValue: { status: pledge.status },
    newValue: { status: "SUCCESS" },
    reason: meta?.reason || (holdsDigital
      ? "Digital reward delivered. Funds are held for 2 days so the buyer can check."
      : holdsPhysical
        ? "Payment received for a reward order. Held until delivery or the dispute window ends."
        : "Reconcile funds into the intermediary account"),
  });

  if (holdsDigital) await deliverDigitalForInspection(pledge.id);
  if (holdsReward) return { ok: true as const, docs: { ok: true as const, skipped: "reward-held" as const } };
  await activateMembershipFromPledge(pledge.id);
  const docs = await onPledgeSuccess(pledge.id);
  return { ok: true as const, docs };
}

async function recoverUnclaimedGroup(ids: string[]) {
  const current = await prisma.pledges.findMany({
    where: { id: { in: ids } },
    select: { status: true, paymentProvider: true },
  });
  const payable = current.filter((line) => line.paymentProvider !== "COD");
  if (payable.length > 0 && payable.every((line) => line.status === "SUCCESS")) {
    return { ok: true as const, skipped: "already-settled" as const, pledgeIds: ids };
  }
  return { ok: false as const, reason: "not-settlable" as const };
}

export async function settlePledgeGroupAsPaid(ids: string[], meta?: { base?: string; reason?: string; userId?: string | null }) {
  const orderedIds = [...new Set(ids)].sort((a, b) => a.localeCompare(b));
  if (!orderedIds.length) return { ok: true as const, pledgeIds: [] as string[] };

  const found = await prisma.pledges.findMany({ where: { id: { in: orderedIds } } });
  const byId = new Map(found.map((pledge) => [pledge.id, pledge]));
  const pledges = orderedIds.map((id) => byId.get(id));
  if (pledges.some((pledge) => !pledge)) return { ok: false as const, reason: "not-found" as const };
  const rows = pledges as ClaimPledge[];
  if (rows.some((pledge) => pledge.status === "REFUNDED" || pledge.status === "FAILED")) {
    return { ok: false as const, reason: "not-settlable" as const };
  }
  if (rows.some((pledge) => pledge.status !== "PENDING")) return recoverUnclaimedGroup(orderedIds);

  try {
    await prisma.$transaction(async (tx) => {
      for (const pledge of rows) {
        const claimed = await claimPledgePayment(tx, pledge, {
          transactionId: meta?.base ? `${meta.base}:${pledge.id}` : undefined,
          reason: meta?.reason,
          userId: meta?.userId,
        });
        if (!claimed) throw new CartSettlementConflict();
      }
      const campaignIds = [...new Set(rows.map((pledge) => pledge.campaignId).filter((id): id is string => Boolean(id)))].sort((a, b) => a.localeCompare(b));
      for (const campaignId of campaignIds) await recalculateCampaignAmount(tx, campaignId);
    }, { maxWait: GROUP_TRANSACTION_MS, timeout: GROUP_TRANSACTION_MS });
  } catch (error) {
    if (error instanceof CartSettlementConflict) return recoverUnclaimedGroup(orderedIds);
    throw error;
  }

  for (const pledge of rows) {
    try {
      await finishPledgeSettlement(pledge, {
        transactionId: meta?.base ? `${meta.base}:${pledge.id}` : undefined,
        reason: meta?.reason,
        userId: meta?.userId,
      });
    } catch (error) {
      console.error("[SETTLE GROUP] post-processing error", pledge.id, error instanceof Error ? error.message : "unknown");
    }
  }
  return { ok: true as const, pledgeIds: rows.map((pledge) => pledge.id) };
}

export async function settlePledgeAsPaid(pledgeId: string, meta?: SettleMeta) {
  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
  });

  if (!pledge) return { ok: false as const, reason: "not-found" as const };
  if (pledge.status === "REFUNDED" || pledge.status === "FAILED") {
    return { ok: false as const, reason: "not-settlable" as const };
  }

  if (pledge.status === "SUCCESS") {
    if (pledge.rewardId && (isPhysicalReward(pledge.fulfillmentType) || isDigitalReward(pledge.fulfillmentType)) && Number(pledge.accountingAmount) <= 0) {
      return { ok: true as const, docs: { ok: true as const, skipped: "reward-held" as const } };
    }
    await activateMembershipFromPledge(pledge.id);
    const docs = await onPledgeSuccess(pledge.id);
    return { ok: true as const, docs };
  }

  const claimed = await prisma.$transaction(async (tx) => {
    const didClaim = await claimPledgePayment(tx, pledge, meta);
    if (!didClaim) return false;
    if (pledge.campaignId) await recalculateCampaignAmount(tx, pledge.campaignId);
    return true;
  });

  if (!claimed) {
    const current = await prisma.pledges.findUnique({
      where: { id: pledge.id },
      select: { status: true },
    });
    if (current?.status === "SUCCESS") {
      await activateMembershipFromPledge(pledge.id);
      return { ok: true as const, docs: { ok: true as const, skipped: "already-settled" as const } };
    }
    return { ok: false as const, reason: "not-settlable" as const };
  }

  return finishPledgeSettlement(pledge, meta);
}
