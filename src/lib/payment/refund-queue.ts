import "server-only";
import prisma from "@/lib/prisma";
import { cleanEvidence, type RefundEvidence } from "@/lib/payment/refund-evidence";
import { refundableAmount, settledRefundAmount, tipRefund } from "@/lib/payment/refund-amount";
import {
  cleanRefundAccount,
  ensureRefundColumns,
  type RefundAccount,
} from "@/lib/payment/refund-account";

export type RefundQueueStatus = "REQUESTED" | "PROCESSING" | "COMPLETED";

export interface RefundQueueRow {
  id: string;
  backerName: string;
  backerEmail: string;
  campaignTitle: string;
  amount: number;
  /** Tip plus its VAT: paid back only when the backer asked for it or an admin ticks the box. */
  tipRefund: number;
  /** What the backer chose when filing the request. */
  tipRequested: boolean;
  refundStatus: string;
  reason: string;
  transferRef: string;
  evidence: RefundEvidence[];
  account: RefundAccount | null;
  transactionId: string;
  paymentProvider: string;
  refundedAt: string | null;
  updatedAt: string;
}

export interface RefundQueueData {
  rows: RefundQueueRow[];
  counts: Record<RefundQueueStatus, number>;
  pendingAmount: number;
}

const ACTIVE: RefundQueueStatus[] = ["REQUESTED", "PROCESSING"];

function parseEvidence(raw: string | null) {
  try {
    return cleanEvidence(JSON.parse(raw || "[]"));
  } catch {
    return [];
  }
}

/**
 * Refund requests an admin still has to pay, plus a short history of finished ones.
 *
 * The platform cannot send money back through SePay (the linked bank is not supported for
 * refunds), so the queue is the working surface for the manual rail: approve, transfer by
 * hand, then record the bank reference that closes the ledger.
 */
export async function listRefundQueue(): Promise<RefundQueueData> {
  await ensureRefundColumns();

  const [requestedCount, processingCount, completedCount, active, completed] = await Promise.all([
    prisma.pledges.count({ where: { refundStatus: "REQUESTED" } }),
    prisma.pledges.count({ where: { refundStatus: "PROCESSING" } }),
    // Only manual refunds carry a bank reference; seeded automatic refunds would drown the queue.
    prisma.pledges.count({ where: { refundStatus: "COMPLETED", refundTransferRef: { not: null } } }),
    prisma.pledges.findMany({
      where: { refundStatus: { in: ACTIVE } },
      orderBy: { updatedAt: "desc" },
      take: 200,
      select: {
        id: true,
        amount: true,
        accountingAmount: true,
        refundAmount: true,
        shippingFee: true,
        tipAmount: true,
        vatAmount: true,
        paidAmount: true,
        depositAmount: true,
        isCashOnDelivery: true,
        handedToCarrierAt: true,
        fulfillmentStatus: true,
        accountingReversedAt: true,
        refundStatus: true,
        refundIncludeTip: true,
        cancellationReason: true,
        refundTransferRef: true,
        refundEvidence: true,
        refundBankName: true,
        refundAccountNumber: true,
        refundAccountHolder: true,
        refundedAt: true,
        updatedAt: true,
        transactionId: true,
        paymentProvider: true,
        users: { select: { name: true, email: true } },
        campaigns: { select: { title: true } },
      },
    }),
    prisma.pledges.findMany({
      where: { refundStatus: "COMPLETED", refundTransferRef: { not: null } },
      orderBy: [{ refundedAt: "desc" }, { updatedAt: "desc" }],
      take: 50,
      select: {
        id: true,
        amount: true,
        accountingAmount: true,
        refundAmount: true,
        shippingFee: true,
        tipAmount: true,
        vatAmount: true,
        paidAmount: true,
        depositAmount: true,
        isCashOnDelivery: true,
        handedToCarrierAt: true,
        fulfillmentStatus: true,
        accountingReversedAt: true,
        refundStatus: true,
        refundIncludeTip: true,
        cancellationReason: true,
        refundTransferRef: true,
        refundEvidence: true,
        refundBankName: true,
        refundAccountNumber: true,
        refundAccountHolder: true,
        refundedAt: true,
        updatedAt: true,
        transactionId: true,
        paymentProvider: true,
        users: { select: { name: true, email: true } },
        campaigns: { select: { title: true } },
      },
    }),
  ]);

  const counts: Record<RefundQueueStatus, number> = {
    REQUESTED: requestedCount,
    PROCESSING: processingCount,
    COMPLETED: completedCount,
  };

  const rows = [...active, ...completed].map((row): RefundQueueRow => {
    const settled = settledRefundAmount(row);
    return {
      id: row.id,
      backerName: row.users?.name || row.users?.email || "Backer",
      backerEmail: row.users?.email || "",
      campaignTitle: row.campaigns?.title || "",
      amount: settled ?? refundableAmount(row),
      tipRefund: row.refundStatus === "COMPLETED" ? 0 : tipRefund(row),
      tipRequested: Boolean(row.refundIncludeTip),
      refundStatus: row.refundStatus,
      reason: row.cancellationReason || "",
      transferRef: row.refundTransferRef || "",
      evidence: parseEvidence(row.refundEvidence),
      account: cleanRefundAccount({
        bankName: row.refundBankName,
        accountNumber: row.refundAccountNumber,
        accountHolder: row.refundAccountHolder,
      }),
      transactionId: row.transactionId,
      paymentProvider: row.paymentProvider,
      refundedAt: row.refundedAt ? row.refundedAt.toISOString() : null,
      updatedAt: row.updatedAt.toISOString(),
    };
  });

  const pendingAmount = rows
    .filter((row) => row.refundStatus === "REQUESTED" || row.refundStatus === "PROCESSING")
    .reduce((sum, row) => sum + row.amount, 0);

  return { rows, counts, pendingAmount };
}
