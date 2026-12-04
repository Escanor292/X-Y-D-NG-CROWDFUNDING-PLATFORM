import { Decimal } from "@prisma/client/runtime/library";
import { prisma } from "@/lib/prisma";
import { isSimulationMode } from "@/lib/platform-settings";
import { recalculateCampaignAmount } from "@/lib/order-fulfillment";
import { refundPledgeLedger } from "@/lib/payment/refund";
import { settlePledgeAsPaid, settlePledgeGroupAsPaid } from "@/lib/payment/settle-pledge";

export function isAdminActor(user: unknown) {
  const actor = user as { role?: string; isAdmin?: boolean } | null | undefined;
  return actor?.role === "ADMIN" || actor?.isAdmin === true;
}

export async function simulationApplies(user: unknown) {
  if (!isAdminActor(user)) return false;
  return isSimulationMode();
}

async function countSimulated(ids: string[]) {
  const rows = await prisma.pledges.findMany({ where: { id: { in: ids }, status: "SUCCESS" } });
  const campaigns = new Set<string>();
  await prisma.$transaction(async (tx) => {
    for (const row of rows) {
      if (Number(row.accountingAmount) <= 0 && Number(row.amount) > 0) {
        await tx.pledges.update({
          where: { id: row.id },
          data: {
            accountingAmount: new Decimal(Number(row.amount)),
            paidAmount: new Decimal(Number(row.chargeAmount || row.amount)),
            receivedAt: row.receivedAt ?? new Date(),
            updatedAt: new Date(),
          },
        });
      }
      if (row.campaignId) campaigns.add(row.campaignId);
    }
    for (const campaignId of [...campaigns].sort()) {
      await recalculateCampaignAmount(tx, campaignId);
    }
  });
}

export async function simulatePaidPledges(ids: string[], userId: string | null) {
  const ordered = [...new Set(ids)].filter(Boolean);
  if (!ordered.length) return { ok: false as const, transactionIds: [] as string[], confirmationUrl: "" };
  const settled = ordered.length === 1
    ? await settlePledgeAsPaid(ordered[0], {
      transactionId: `SIM-${ordered[0]}`,
      reason: "Simulate payment",
      userId,
    })
    : await settlePledgeGroupAsPaid(ordered, {
      base: "SIM",
      reason: "Simulate payment for the whole cart",
      userId,
    });
  if (!settled.ok) return { ok: false as const, transactionIds: [] as string[], confirmationUrl: "" };
  await countSimulated(ordered);
  const rows = await prisma.pledges.findMany({
    where: { id: { in: ordered } },
    select: { id: true, transactionId: true, fulfillmentType: true },
  });
  const physical = rows.find((row) => row.fulfillmentType === "PHYSICAL");
  const transactionId = rows[0]?.transactionId || `SIM-${ordered[0]}`;
  const confirmationUrl = physical
    ? `/don-hang/${physical.id}`
    : `/payment-success?status=success&ref=${encodeURIComponent(transactionId)}`;
  return { ok: true as const, transactionIds: rows.map((row) => row.transactionId), confirmationUrl };
}

export function simulatedPayload(transactionId: string, extra: Record<string, unknown> = {}) {
  return {
    simulated: true,
    status: "SUCCESS",
    paymentProvider: "SIMULATION",
    message: "Simulation recorded the payment. The order is added to the amount raised and shown in the supporter list.",
    confirmationUrl: `/payment-success?status=success&ref=${encodeURIComponent(transactionId)}`,
    ...extra,
  };
}

export async function wipeSimulatedPledges() {
  const rows = await prisma.pledges.findMany({
    where: {
      OR: [
        { transactionId: { startsWith: "SIM-" } },
        { transactionId: { startsWith: "SIM:" } },
      ],
    },
    select: {
      id: true,
      status: true,
      membershipId: true,
      rewardId: true,
      quantity: true,
      stockReserved: true,
    },
  });
  let removed = 0;
  for (const row of rows) {
    if (row.status === "SUCCESS") {
      const ok = await refundPledgeLedger(row.id, "Delete simulated data");
      if (ok) removed += 1;
    } else {
      // A simulated order that never settled still holds its stock; release it so the reward can
      // be sold again instead of staying reserved by a deleted test order.
      if (row.stockReserved && row.rewardId) {
        await prisma.rewards.update({
          where: { id: row.rewardId },
          data: { stock: { increment: row.quantity }, updatedAt: new Date() },
        });
      }
      await prisma.pledges.update({
        where: { id: row.id },
        data: {
          status: "FAILED",
          stockReserved: false,
          fulfillmentStatus: row.rewardId ? "CANCELED" : "NOT_APPLICABLE",
          cancellationReason: "Simulated data removed",
          updatedAt: new Date(),
        },
      });
      removed += 1;
    }
    if (row.membershipId) {
      await prisma.memberships.updateMany({
        where: { id: row.membershipId },
        data: {
          status: "EXPIRED",
          holdUntil: null,
          pendingPledgeId: null,
          pendingKind: null,
          pendingTierId: null,
          pendingVersionId: null,
          updatedAt: new Date(),
        },
      });
    }
  }
  if (rows.length) {
    await prisma.donation_certificates.deleteMany({ where: { pledgeId: { in: rows.map((row) => row.id) } } });
  }
  return { removed, total: rows.length };
}
