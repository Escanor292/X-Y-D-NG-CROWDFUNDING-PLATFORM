import { Decimal } from "@prisma/client/runtime/library";
import prisma from "@/lib/prisma";
import { revokeDigitalWarehouseItem } from "@/lib/digital-warehouse";
import { recalculateCampaignAmount } from "@/lib/order-fulfillment";
import { notificationService } from "@/services/db/notification.service";
import { cleanEvidence, saveRefundEvidence, type RefundEvidence } from "@/lib/payment/refund-evidence";
import {
  cleanRefundAccount,
  ensureRefundColumns,
  loadRefundTipChoice,
  saveRefundAccount,
  saveRefundTipChoice,
  type RefundAccount,
} from "@/lib/payment/refund-account";
import { createAuditLog } from "@/lib/audit";
import { refundableAmount, settledRefundAmount, tipRefund } from "@/lib/payment/refund-amount";
import {
  canCompleteRefund,
  canRequestRefund,
  canReviewRefund,
  canSimulateRefund,
  isSimulatedPledge,
  refundStatusLabel,
} from "@/lib/payment/refund-rules";

export {
  canCompleteRefund,
  canRequestRefund,
  canReviewRefund,
  canSimulateRefund,
  isSimulatedPledge,
  refundStatusLabel,
};

/**
 * Reverse the ledger for one order.
 * `fromProcessing` is only for a refund whose money already left through the SePay refund
 * rail: that path parks the order in PROCESSING while the bank transfer runs and finishes
 * the ledger afterwards, in the same call chain.
 */
export async function refundPledgeLedger(
  pledgeId: string,
  reason: string,
  options: { fromProcessing?: boolean; transferRef?: string; includeTip?: boolean } = {},
) {
  const fromProcessing = options.fromProcessing === true;
  const transferRef = String(options.transferRef || "").trim().slice(0, 64);
  const now = new Date();
  const claimed = await prisma.$transaction(async (tx) => {
    const pledge = await tx.pledges.findUnique({
      where: { id: pledgeId },
      select: {
        id: true,
        campaignId: true,
        userId: true,
        membershipId: true,
        rewardId: true,
        quantity: true,
        amount: true,
        accountingAmount: true,
        refundAmount: true,
        status: true,
        refundStatus: true,
        stockReserved: true,
        cancellationReason: true,
        transactionId: true,
        shippingFee: true,
        tipAmount: true,
        vatAmount: true,
        paidAmount: true,
        depositAmount: true,
        isCashOnDelivery: true,
        handedToCarrierAt: true,
        fulfillmentStatus: true,
        accountingReversedAt: true,
      },
    });
    if (!pledge || !canCompleteRefund(pledge, fromProcessing)) return null;
    // A cancellation or return already settled the amount (goods + shipping, minus any fee).
    // Keep that figure even when it is 0, and only add the tip the admin explicitly approved.
    const includeTip = options.includeTip ?? (await loadRefundTipChoice(pledgeId));
    const settledAmount = settledRefundAmount(pledge);
    const refundAmount =
      settledAmount !== null
        ? settledAmount + (includeTip ? tipRefund(pledge) : 0)
        : refundableAmount(pledge, { includeTip });
    const updated = await tx.pledges.updateMany({
      where: {
        id: pledge.id,
        status: "SUCCESS",
        refundStatus: { notIn: fromProcessing ? ["COMPLETED"] : ["COMPLETED", "PROCESSING"] },
        stockReserved: pledge.stockReserved,
      },
      data: {
        refundStatus: "COMPLETED",
        refundedAt: now,
        refundTransferRef: transferRef || undefined,
        refundAmount: new Decimal(refundAmount),
        status: "REFUNDED",
        stockReserved: false,
        accountingReversedAt: now,
        fulfillmentStatus: pledge.rewardId ? "CANCELED" : "NOT_APPLICABLE",
        cancellationReason: pledge.cancellationReason || reason,
        updatedAt: now,
      },
    });
    if (updated.count !== 1) return null;
    if (pledge.stockReserved && pledge.rewardId) {
      await tx.rewards.update({
        where: { id: pledge.rewardId },
        data: { stock: { increment: pledge.quantity }, updatedAt: now },
      });
    }
    if (pledge.membershipId) {
      await tx.memberships.updateMany({
        where: { id: pledge.membershipId },
        data: {
          status: "EXPIRED",
          holdUntil: null,
          pendingPledgeId: null,
          pendingKind: null,
          pendingTierId: null,
          pendingVersionId: null,
          updatedAt: now,
        },
      });
    }
    await tx.donation_certificates.deleteMany({ where: { pledgeId: pledge.id } });
    if (pledge.campaignId) await recalculateCampaignAmount(tx as any, pledge.campaignId);
    return { ...pledge, refundAmount };
  });
  if (!claimed) return false;
  await revokeDigitalWarehouseItem(claimed.id);
  if (claimed.userId) {
    notificationService.send({
      userId: claimed.userId,
      type: "REFUND_PROCESSED",
      title: "Refunded",
      message: reason,
      payload: { pledgeId: claimed.id, amount: claimed.refundAmount, href: `/don-hang/${claimed.id}` },
    });
  }
  return true;
}

async function closePendingPledges(campaignId: string, reason: string) {
  const now = new Date();
  const pending = await prisma.pledges.findMany({
    where: { campaignId, status: "PENDING" },
    select: { id: true, rewardId: true, quantity: true, stockReserved: true },
  });
  for (const pledge of pending) {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.pledges.updateMany({
        where: { id: pledge.id, status: "PENDING" },
        data: {
          status: "FAILED",
          stockReserved: false,
          fulfillmentStatus: pledge.rewardId ? "CANCELED" : "NOT_APPLICABLE",
          cancellationReason: reason,
          updatedAt: now,
        },
      });
      if (updated.count !== 1) return;
      if (pledge.stockReserved && pledge.rewardId) {
        await tx.rewards.update({
          where: { id: pledge.rewardId },
          data: { stock: { increment: pledge.quantity }, updatedAt: now },
        });
      }
    });
  }
}

export async function requestRefund(
  pledgeId: string,
  reason: string,
  evidence: RefundEvidence[] = [],
  account: unknown = null,
  options: { includeTip?: boolean } = {},
) {
  const note = reason.trim().slice(0, 240);
  if (note.length < 8) return { ok: false as const, error: "Refund reason must be at least 8 characters." };
  await ensureRefundColumns();
  const files = cleanEvidence(evidence);
  if (files.length === 0) return { ok: false as const, error: "Please send at least one photo or video of the item." };
  const payoutAccount = cleanRefundAccount(account);
  if (!payoutAccount) {
    return { ok: false as const, error: "Please enter the bank, account number, and account holder that should receive the refund." };
  }
  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
    select: { id: true, status: true, refundStatus: true, userId: true, campaignId: true },
  });
  if (!pledge || !canRequestRefund(pledge)) {
    return { ok: false as const, error: "A refund cannot be requested for this order." };
  }
  await prisma.pledges.update({
    where: { id: pledge.id },
    data: {
      refundStatus: "REQUESTED",
      refundTransferRef: null,
      cancellationReason: `Refund requested: ${note}`,
      updatedAt: new Date(),
    },
  });
  await saveRefundEvidence(pledge.id, files);
  await saveRefundAccount(pledge.id, payoutAccount);
  await saveRefundTipChoice(pledge.id, options.includeTip === true);
  return { ok: true as const, status: "REQUESTED" as const };
}

export async function rejectRefund(pledgeId: string, note: string) {
  const reason = note.trim().slice(0, 240) || "Admin rejected the refund request";
  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
    select: { id: true, status: true, refundStatus: true, userId: true },
  });
  if (!pledge || !canReviewRefund(pledge)) {
    return { ok: false as const, error: "No refund request to reject." };
  }
  await prisma.pledges.update({
    where: { id: pledge.id },
    data: {
      refundStatus: "NO_REFUND",
      cancellationReason: `Refund declined: ${reason}`,
      updatedAt: new Date(),
    },
  });
  if (pledge.userId) {
    notificationService.send({
      userId: pledge.userId,
      type: "REFUND_PROCESSED",
      title: "Refund request declined",
      message: reason,
      payload: { pledgeId: pledge.id, href: `/don-hang/${pledge.id}` },
    });
  }
  return { ok: true as const, status: "NO_REFUND" as const };
}

/**
 * Approve a manual refund without touching the books yet.
 *
 * Works for a backer's request and for an admin refunding a paid order directly. The order is
 * parked in PROCESSING while the admin makes the bank transfer. Only `completeRefund` reverses
 * the ledger, so the books never say "refunded" before the money has actually left the escrow
 * account.
 */
export async function startManualRefund(pledgeId: string, note: string) {
  const reason = note.trim().slice(0, 200) || "Admin approved the refund; waiting for the bank transfer";
  await ensureRefundColumns();
  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
    select: { id: true, status: true, refundStatus: true, userId: true, transactionId: true },
  });
  if (!pledge || pledge.status !== "SUCCESS") {
    return { ok: false as const, error: "Only a paid order can be refunded." };
  }
  if (isSimulatedPledge(pledge.transactionId)) {
    return { ok: false as const, error: "This is a simulated order. Use the simulated refund instead." };
  }
  const from = ["REQUESTED", "NO_REFUND", "FAILED"];
  if (!from.includes(pledge.refundStatus)) {
    return { ok: false as const, error: "This refund is already being handled." };
  }
  const updated = await prisma.pledges.updateMany({
    where: { id: pledgeId, status: "SUCCESS", refundStatus: { in: from } },
    data: {
      refundStatus: "PROCESSING",
      refundTransferRef: null,
      cancellationReason: `Refund approved: ${reason}`.slice(0, 240),
      updatedAt: new Date(),
    },
  });
  if (updated.count !== 1) return { ok: false as const, error: "This refund is being handled in another session." };
  await createAuditLog({
    action: "UPDATE",
    entityType: "PLEDGE",
    entityId: pledge.id,
    oldValue: { refundStatus: pledge.refundStatus },
    newValue: { refundStatus: "PROCESSING", reason },
    reason,
  });
  if (pledge.userId) {
    notificationService.send({
      userId: pledge.userId,
      type: "REFUND_PROCESSED",
      title: "Refund approved",
      message: "The refund was approved and is on its way to your bank account.",
      payload: { pledgeId: pledge.id, href: `/don-hang/${pledge.id}` },
    });
  }
  return { ok: true as const, status: "PROCESSING" as const };
}

/**
 * Reverse the ledger once the money has left.
 * `fromProcessing` also accepts an order parked in PROCESSING by `startManualRefund`.
 */
export async function completeRefund(
  pledgeId: string,
  reason: string,
  options: { transferRef?: string; fromProcessing?: boolean; includeTip?: boolean } = {},
) {
  const transferRef = String(options.transferRef || "").trim().slice(0, 64);
  await ensureRefundColumns();
  const base = reason.trim().slice(0, 200) || "Admin confirmed the bank transfer";
  const note = (transferRef ? `${base} — bank ref ${transferRef}` : base).slice(0, 240);
  const ok = await refundPledgeLedger(pledgeId, note, {
    fromProcessing: options.fromProcessing,
    transferRef,
    includeTip: options.includeTip,
  });
  if (!ok) return { ok: false as const, error: "Could not refund this order. It may be unpaid or already refunded." };
  await createAuditLog({
    action: "UPDATE",
    entityType: "PLEDGE",
    entityId: pledgeId,
    oldValue: { refundStatus: "PROCESSING" },
    newValue: {
      refundStatus: "COMPLETED",
      rail: "manual",
      transferRef: transferRef || null,
      includeTip: options.includeTip === true,
    },
    reason: note,
  });
  return { ok: true as const, status: "COMPLETED" as const, simulated: false as const };
}

export async function simulateRefund(
  pledgeId: string,
  reason: string,
  simulationOn: boolean,
  evidence: RefundEvidence[] = [],
  options: { includeTip?: boolean } = {},
) {
  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
    select: { id: true, status: true, refundStatus: true, transactionId: true },
  });
  if (!pledge || !canSimulateRefund(pledge, simulationOn)) {
    return { ok: false as const, error: "Simulate a refund only when simulation mode is on, or for SIM- orders not yet refunded." };
  }
  const files = cleanEvidence(evidence);
  if (files.length) await saveRefundEvidence(pledgeId, files);
  const note = `Simulated refund${reason.trim() ? `: ${reason.trim().slice(0, 200)}` : ""}`;
  const ok = await refundPledgeLedger(pledgeId, note, { includeTip: options.includeTip });
  if (!ok) return { ok: false as const, error: "Could not simulate the refund." };
  return { ok: true as const, status: "COMPLETED" as const, simulated: true as const };
}

export async function processCampaignRefund(campaignId: string) {
  try {
    const campaign = await prisma.campaigns.findUnique({ where: { id: campaignId } });
    if (!campaign) throw new Error("Campaign not found");
    if (campaign.status !== "FAILED" && campaign.status !== "CANCELED") {
      throw new Error("Project is not in a refundable state (must be FAILED or CANCELED)");
    }

    await closePendingPledges(campaignId, "Campaign canceled; pending payment session closed");

    const pledges = await prisma.pledges.findMany({
      where: { campaignId, status: "SUCCESS", refundStatus: { in: ["NO_REFUND", "REQUESTED", "FAILED"] } },
    });

    if (pledges.length === 0) {
      await prisma.$transaction((tx) => recalculateCampaignAmount(tx as any, campaignId));
      return {
        success: true,
        refundedCount: 0,
        total: 0,
        note: "Ledger only. Bank refunds are done by hand because there is no intermediary bank yet.",
      };
    }

    let refundedCount = 0;
    for (const pledge of pledges) {
      try {
        const ok = await refundPledgeLedger(pledge.id, "Reverse the ledger when a campaign fails or is canceled");
        if (ok) refundedCount++;
      } catch (err) {
        console.error(`[REFUND_ERROR] Failed to refund transaction ${pledge.transactionId}`, err);
        await prisma.pledges.update({ where: { id: pledge.id }, data: { refundStatus: "FAILED" } });
      }
    }

    await prisma.$transaction((tx) => recalculateCampaignAmount(tx as any, campaignId));

    return {
      success: true,
      refundedCount,
      total: pledges.length,
      note: "Ledger only. Bank refunds are done by hand because there is no intermediary bank yet.",
    };
  } catch (error) {
    console.error("[REFUND_PROCESS_ERROR]", error);
    throw error;
  }
}

export const processRefund = processCampaignRefund;
