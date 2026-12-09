import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { isSimulatedPledge } from "@/lib/payment/refund-rules";
import { refundPledgeLedger } from "@/lib/payment/refund";
import { refundableAmount, settledRefundAmount } from "@/lib/payment/refund-amount";
import { loadRefundTipChoice } from "@/lib/payment/refund-account";
import {
  findIncomingSepayTransaction,
  isSepayRefundConfigured,
  refundSepayTransaction,
} from "@/lib/payment/sepay-refund";

/**
 * Moving money back to a backer.
 *
 * One rail can actually send the money, plus a fallback:
 *
 * 1. `sepay` — SePay refunds the incoming transaction to the account that transferred it, so the
 *    backer never types a bank account. Needs a VietinBank business account with refunds enabled
 *    on SePay (SEPAY_BANK_ACCOUNT_ID + SEPAY_REFUND_ENABLED=1).
 * 2. `manual` — reverse the ledger only; an admin transfers by hand.
 *
 * Whichever path runs, the order is claimed into `refundStatus = PROCESSING` first, the money is
 * sent, and only then is the ledger reversed. If the transfer fails the order goes to FAILED and
 * the books stay untouched. The rail uses one idempotency key per order, so a retry returns the
 * original transfer instead of paying twice.
 */

/** A refund can start from these states only; PROCESSING is a claim held by an in-flight transfer. */
const CLAIMABLE_REFUND_STATUS = ["NO_REFUND", "REQUESTED", "FAILED"] as const;

export type RefundRail = "sepay" | "manual";

export async function resolveRefundRail(): Promise<RefundRail> {
  return (await isSepayRefundConfigured()) ? "sepay" : "manual";
}

export type RefundPayoutOutcome =
  | {
      ok: true;
      status: "REFUNDED";
      refundStatus: "COMPLETED";
      amount: number;
      rail: RefundRail;
      referenceId: string;
      payoutId: string;
      state: string;
      simulated: false;
    }
  | {
      ok: false;
      code:
        | "not-configured"
        | "not-found"
        | "not-paid"
        | "simulated"
        | "already-refunded"
        | "conflict"
        | "no-incoming-transaction"
        | "unsupported-bank"
        | "not-available"
        | "provider-error"
        | "ledger-failed";
      error: string;
    };

type Failure = Extract<RefundPayoutOutcome, { ok: false }>;

type RefundablePledge = {
  id: string;
  status: string;
  refundStatus: string;
  refundAmount: unknown;
  accountingAmount: unknown;
  amount: unknown;
  totalAmount: unknown;
  shippingFee: unknown;
  tipAmount: unknown;
  vatAmount: unknown;
  paidAmount: unknown;
  depositAmount: unknown;
  isCashOnDelivery: boolean;
  handedToCarrierAt: Date | null;
  fulfillmentStatus: string;
  accountingReversedAt?: Date | null;
  userId: string | null;
  transactionId: string;
  checkoutGroupId: string | null;
};

async function loadRefundable(
  pledgeId: string,
  includeTip?: boolean,
): Promise<{ ok: true; pledge: RefundablePledge; amount: number } | Failure> {
  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
    select: {
      id: true,
      status: true,
      refundStatus: true,
      refundAmount: true,
      accountingAmount: true,
      amount: true,
      totalAmount: true,
      shippingFee: true,
      tipAmount: true,
      vatAmount: true,
      paidAmount: true,
      depositAmount: true,
      isCashOnDelivery: true,
      handedToCarrierAt: true,
      fulfillmentStatus: true,
      accountingReversedAt: true,
      userId: true,
      transactionId: true,
      checkoutGroupId: true,
    },
  });
  if (!pledge) return { ok: false, code: "not-found", error: "Không tìm thấy đơn hàng." };
  if (isSimulatedPledge(pledge.transactionId)) {
    return {
      ok: false,
      code: "simulated",
      error: "Đơn mô phỏng không chuyển khoản thật. Dùng chức năng hoàn tiền mô phỏng.",
    };
  }
  if (pledge.status === "REFUNDED" || pledge.refundStatus === "COMPLETED") {
    return { ok: false, code: "already-refunded", error: "Đơn này đã được hoàn tiền." };
  }
  if (pledge.status !== "SUCCESS") {
    return { ok: false, code: "not-paid", error: "Chỉ hoàn tiền cho đơn đã thanh toán thành công." };
  }
  const tipChoice = includeTip ?? (await loadRefundTipChoice(pledgeId));
  const settled = settledRefundAmount(pledge);
  const amount = Math.round(settled ?? refundableAmount(pledge, { includeTip: tipChoice }));
  if (amount <= 0) {
    return { ok: false, code: "provider-error", error: "Đơn này không còn số tiền nào để hoàn." };
  }
  return { ok: true, pledge, amount };
}

/** Claim the order so two admins, or a double click, cannot start the same refund twice. */
async function claimRefund(pledgeId: string) {
  const claimed = await prisma.pledges.updateMany({
    where: { id: pledgeId, status: "SUCCESS", refundStatus: { in: [...CLAIMABLE_REFUND_STATUS] } },
    data: { refundStatus: "PROCESSING", updatedAt: new Date() },
  });
  return claimed.count === 1;
}

async function releaseToFailed(pledgeId: string, message: string) {
  await prisma.pledges.updateMany({
    where: { id: pledgeId, refundStatus: "PROCESSING" },
    data: {
      refundStatus: "FAILED",
      cancellationReason: `Refund transfer failed: ${message}`.slice(0, 240),
      updatedAt: new Date(),
    },
  });
}

async function finishLedger(pledgeId: string, note: string, meta: Record<string, unknown>): Promise<boolean> {
  const reversed = await refundPledgeLedger(pledgeId, note, { fromProcessing: true });
  await createAuditLog({
    action: "UPDATE",
    entityType: "PLEDGE",
    entityId: pledgeId,
    oldValue: { refundStatus: "PROCESSING" },
    newValue: { refundStatus: reversed ? "COMPLETED" : "PROCESSING", ...meta },
    reason: note,
  });
  return reversed;
}

/**
 * Refund one paid order through SePay.
 * Without the rail configured nothing is sent and the caller falls back to the ledger-only path.
 */
export async function payRefundToSupporter(
  pledgeId: string,
  options: { reason?: string; includeTip?: boolean } = {},
): Promise<RefundPayoutOutcome> {
  if (!(await isSepayRefundConfigured())) {
    return {
      ok: false,
      code: "not-configured",
      error:
        "Chưa cấu hình hoàn tiền tự động. Cần tài khoản VietinBank doanh nghiệp đã được SePay bật refund (SEPAY_BANK_ACCOUNT_ID + SEPAY_REFUND_ENABLED=1); hiện chỉ đảo sổ được.",
    };
  }

  const loaded = await loadRefundable(pledgeId, options.includeTip);
  if ("code" in loaded) return loaded;

  const incoming = await findIncomingSepayTransaction(loaded.pledge);
  if (!incoming) {
    return {
      ok: false,
      code: "no-incoming-transaction",
      error: "Không tìm thấy giao dịch tiền vào của đơn này trên SePay, nên không hoàn tự động được.",
    };
  }
  if (!(await claimRefund(pledgeId))) {
    return { ok: false, code: "conflict", error: "Đơn này đang được hoàn tiền ở một phiên khác." };
  }

  const refund = await refundSepayTransaction({
    transactionId: incoming.sepayId,
    pledgeId,
    amount: loaded.amount,
  });

  if (!refund.ok) {
    await releaseToFailed(pledgeId, refund.message);
    const mapped: Failure["code"] =
      refund.code === "unsupported-bank"
        ? "unsupported-bank"
        : refund.code === "not-available"
          ? "not-available"
          : "provider-error";
    return { ok: false, code: mapped, error: refund.message };
  }

  const note = (options.reason || "Admin approved the refund; SePay sent it back to the payer account").slice(0, 240);
  const done = await finishLedger(pledgeId, note, {
    rail: "sepay",
    sepayTransactionId: incoming.sepayId,
    refundId: refund.refundId,
    amount: loaded.amount,
  });
  if (!done) {
    return {
      ok: false,
      code: "ledger-failed",
      error: "SePay đã nhận lệnh hoàn nhưng sổ chưa đối được. Đơn đang ở trạng thái Đang hoàn tiền — dùng chức năng tiếp tục.",
    };
  }

  return {
    ok: true,
    status: "REFUNDED",
    refundStatus: "COMPLETED",
    amount: loaded.amount,
    rail: "sepay",
    referenceId: refund.refundId,
    payoutId: refund.refundId,
    state: refund.status,
    simulated: false,
  };
}

/**
 * Finish a refund left in PROCESSING (session crashed, ledger step failed, request timed out).
 * The SePay call is idempotent, so re-sending with the same key returns the original refund.
 */
export async function resumeRefundPayout(
  pledgeId: string,
  options: { includeTip?: boolean } = {},
): Promise<RefundPayoutOutcome> {
  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
    select: {
      id: true,
      status: true,
      refundStatus: true,
      userId: true,
      checkoutGroupId: true,
      refundAmount: true,
      accountingAmount: true,
      amount: true,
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
  if (!pledge) return { ok: false, code: "not-found", error: "Không tìm thấy đơn hàng." };
  if (pledge.refundStatus === "COMPLETED") {
    return { ok: false, code: "already-refunded", error: "Đơn này đã hoàn tiền xong." };
  }
  if (pledge.refundStatus !== "PROCESSING") {
    return { ok: false, code: "conflict", error: "Đơn này không ở trạng thái đang hoàn tiền." };
  }
  if (!(await isSepayRefundConfigured())) {
    return {
      ok: false,
      code: "not-configured",
      error: "Đơn đang ở trạng thái đang hoàn tiền nhưng chưa cấu hình rail hoàn tiền SePay.",
    };
  }

  const tipChoice = options.includeTip ?? (await loadRefundTipChoice(pledgeId));
  const settled = settledRefundAmount(pledge);
  const amount = Math.round(settled ?? refundableAmount(pledge, { includeTip: tipChoice }));
  const incoming = await findIncomingSepayTransaction(pledge);
  if (!incoming) {
    return { ok: false, code: "no-incoming-transaction", error: "Không tìm thấy giao dịch tiền vào của đơn này." };
  }

  const refund = await refundSepayTransaction({ transactionId: incoming.sepayId, pledgeId, amount });
  if (!refund.ok) {
    if (refund.code === "unsupported-bank" || refund.code === "not-available") {
      return {
        ok: false,
        code: refund.code === "unsupported-bank" ? "unsupported-bank" : "not-available",
        error: refund.message,
      };
    }
    return { ok: false, code: "provider-error", error: refund.message };
  }

  const done = await finishLedger(pledge.id, "Refund confirmed at SePay", {
    rail: "sepay",
    refundId: refund.refundId,
  });
  if (!done) return { ok: false, code: "ledger-failed", error: "Chưa đối được sổ cho đơn này." };

  return {
    ok: true,
    status: "REFUNDED",
    refundStatus: "COMPLETED",
    amount,
    rail: "sepay",
    referenceId: refund.refundId,
    payoutId: refund.refundId,
    state: refund.status,
    simulated: false,
  };
}
