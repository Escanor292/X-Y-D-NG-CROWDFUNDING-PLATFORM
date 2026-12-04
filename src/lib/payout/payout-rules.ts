import { DEFAULT_PLATFORM_FEE_RATE, calculatePlatformFee } from "@/lib/funding-model";
import { REVERSING_FULFILLMENT_STATUSES } from "@/lib/order-fulfillment";
import { MIN_PAYOUT_AMOUNT } from "@/lib/payout/payout-types";

export { MIN_PAYOUT_AMOUNT };

/**
 * Payout maths, kept free of the database so it can be tested on its own.
 *
 * A creator can only withdraw money the books already credited to them (`accountingAmount > 0`,
 * written by the escrow release and by order settlements), minus the platform fee of that order,
 * minus what was already paid out and what is still waiting in a pending request.
 *
 * Cash on delivery is the one shape that needs extra care: the carrier hands the goods value to
 * the creator in cash, so the platform only holds the online deposit of that order. The fee is
 * charged on the whole order and taken out of that deposit.
 */
export interface PayoutLedgerRow {
  campaignId: string | null;
  feeRate: number;
  /** Money the platform owes the creator for this order, gross before the fee. */
  released: number;
  /** Platform fee charged on that money. */
  fee: number;
}

export interface PayoutBalance {
  grossReleased: number;
  platformFee: number;
  netEarned: number;
  heldInEscrow: number;
  totalPaid: number;
  totalPending: number;
  withdrawable: number;
}

/** One order, already flattened to plain values so the ledger can be tested without a database. */
export interface PayoutPledgeInput {
  status: string;
  refundStatus: string | null;
  /** Money the books already credited to the creator for this order (gross, before the fee). */
  accountingAmount: number;
  /** Goods value of the order (the price the backer paid for the reward itself). */
  amount: number;
  /** Online part of a cash-on-delivery order; the rest is collected by the carrier. */
  depositAmount: number;
  /** Part of the deposit the platform kept when the buyer cancelled, paid to the creator. */
  cancellationFeeAmount: number;
  isCashOnDelivery: boolean | null;
  accountingReversedAt: Date | null;
  fulfillmentStatus: string | null;
  /** The campaign that earns this order: its own campaign, or the campaign behind a shop reward. */
  campaignId: string | null;
  /** Fee rate of that campaign; 0 means the default platform fee. */
  feeRate: number;
}

function feeRateOf(pledge: PayoutPledgeInput) {
  const rate = Number(pledge.feeRate);
  return Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_PLATFORM_FEE_RATE;
}

/** A buyer cancellation is the only case where money is kept without the order being delivered. */
function isRetainedCancellation(pledge: PayoutPledgeInput) {
  return pledge.cancellationFeeAmount > 0;
}

function isReversing(pledge: PayoutPledgeInput) {
  return Boolean(
    pledge.fulfillmentStatus &&
      REVERSING_FULFILLMENT_STATUSES.includes(
        pledge.fulfillmentStatus as (typeof REVERSING_FULFILLMENT_STATUSES)[number],
      ),
  );
}

/** A successful, unrefunded order that simply has not left escrow yet. */
function canStillRelease(pledge: PayoutPledgeInput) {
  return (
    pledge.accountingAmount <= 0 &&
    !pledge.accountingReversedAt &&
    pledge.status === "SUCCESS" &&
    (pledge.refundStatus || "NO_REFUND") === "NO_REFUND" &&
    !isReversing(pledge)
  );
}

/**
 * Whether this order may feed the payout balance at all.
 *
 * `accountingAmount` is the honest ledger: settlements write what the creator keeps and zero it
 * when the money goes back. A cancelled order that kept a forfeited deposit therefore still
 * counts, while a fully refunded one does not.
 */
export function isPayoutEligiblePledge(pledge: PayoutPledgeInput): boolean {
  if (pledge.accountingAmount <= 0) return false;
  if (pledge.accountingReversedAt) return false;
  // A cancelled order that kept a forfeited deposit is payable even though it is not SUCCESS.
  if (isRetainedCancellation(pledge)) return true;
  if (pledge.status !== "SUCCESS") return false;
  if ((pledge.refundStatus || "NO_REFUND") !== "NO_REFUND") return false;
  if (isReversing(pledge)) return false;
  return true;
}

/** Splits a creator's orders into payable money (per order) and money the platform still holds. */
export function splitPayoutPledges(pledges: PayoutPledgeInput[]): {
  rows: PayoutLedgerRow[];
  heldInEscrow: number;
} {
  const rows: PayoutLedgerRow[] = [];
  let heldInEscrow = 0;

  for (const pledge of pledges) {
    const campaignId = pledge.campaignId;
    const feeRate = feeRateOf(pledge);

    if (!isPayoutEligiblePledge(pledge)) {
      // Money still waiting for delivery or the protection window, so the creator can see it.
      if (canStillRelease(pledge)) {
        heldInEscrow += pledge.isCashOnDelivery
          ? Math.max(0, pledge.depositAmount)
          : Math.max(0, pledge.amount);
      }
      continue;
    }

    if (isRetainedCancellation(pledge)) {
      // The buyer cancelled and forfeited the deposit: the creator keeps the booked part, and the
      // fee is charged on that money rather than on an order that will never ship.
      const released = Math.max(0, pledge.accountingAmount);
      rows.push({ campaignId, feeRate, released, fee: calculatePlatformFee(released, feeRate) });
      continue;
    }

    if (pledge.isCashOnDelivery) {
      // The carrier already paid the goods value to the creator; only the deposit is ours to send,
      // while the fee is still charged on the whole order and taken out of that deposit.
      const released = Math.max(0, pledge.depositAmount);
      if (released <= 0) continue;
      const fee = Math.min(released, calculatePlatformFee(Math.max(0, pledge.amount), feeRate));
      rows.push({ campaignId, feeRate, released, fee });
      continue;
    }

    const released = Math.max(0, pledge.accountingAmount);
    if (released <= 0) continue;
    rows.push({ campaignId, feeRate, released, fee: calculatePlatformFee(released, feeRate) });
  }

  return { rows, heldInEscrow };
}

export function summarizePayout(input: {
  rows: PayoutLedgerRow[];
  paid: number;
  pending: number;
  /** Money escrow still holds, already summed by `splitPayoutPledges`. */
  heldInEscrow?: number;
}): PayoutBalance {
  let grossReleased = 0;
  let platformFee = 0;

  for (const row of input.rows) {
    const released = Math.max(0, Math.round(row.released));
    if (released <= 0) continue;
    grossReleased += released;
    // A fee can never eat more than the money it is charged on.
    platformFee += Math.min(released, Math.max(0, Math.round(row.fee)));
  }

  const netEarned = Math.max(0, grossReleased - platformFee);
  const totalPaid = Math.max(0, Math.round(input.paid));
  const totalPending = Math.max(0, Math.round(input.pending));

  return {
    grossReleased,
    platformFee,
    netEarned,
    heldInEscrow: Math.max(0, Math.round(input.heldInEscrow || 0)),
    totalPaid,
    totalPending,
    withdrawable: Math.max(0, netEarned - totalPaid - totalPending),
  };
}

/**
 * Withdrawals made through the removed legacy wallets live in `bank_transactions`. Anything real
 * still there must stay subtracted, and demo simulation rows never moved money so they must not
 * reserve any.
 */
export const LEGACY_WITHDRAWAL_OUTCOMES = [
  "PAYOUT_PENDING",
  "PAYOUT_APPROVED",
  "PAYOUT_COMPLETED",
  "WITHDRAWAL_PENDING",
  "WITHDRAWAL_COMPLETED",
] as const;

export interface LegacyWithdrawalRow {
  amount: unknown;
  outcome: string | null;
  rawPayload: string | null;
}

/** Money already asked for through the legacy wallet, split into finished and still waiting. */
export function summarizeLegacyWithdrawals(rows: LegacyWithdrawalRow[]): { paid: number; pending: number } {
  let paid = 0;
  let pending = 0;

  for (const row of rows) {
    if ((row.rawPayload || "").includes('"isSimulated":true')) continue;
    const amount = Math.max(0, Math.round(Number(row.amount) || 0));
    if ((row.outcome || "").endsWith("COMPLETED")) paid += amount;
    else pending += amount;
  }

  return { paid, pending };
}

export function validatePayoutAmount(
  amount: unknown,
  withdrawable: number,
): { ok: true; amount: number } | { ok: false; error: string } {
  const value = Math.round(Number(amount));
  if (!Number.isFinite(value) || value <= 0) {
    return { ok: false, error: "Enter the amount you want to withdraw." };
  }
  if (value < MIN_PAYOUT_AMOUNT) {
    return {
      ok: false,
      error: `The minimum withdrawal is ${MIN_PAYOUT_AMOUNT.toLocaleString("vi-VN")}₫.`,
    };
  }
  if (value > Math.max(0, Math.round(withdrawable))) {
    return {
      ok: false,
      error: `You can withdraw at most ${Math.max(0, Math.round(withdrawable)).toLocaleString("vi-VN")}₫ right now.`,
    };
  }
  return { ok: true, amount: value };
}

export interface PayoutBankAccount {
  bankName: string;
  bankAccount: string;
  bankHolder: string;
}

/** All three fields or nothing: a half-filled account cannot receive a transfer. */
export function cleanPayoutBank(input: unknown): PayoutBankAccount | null {
  if (!input || typeof input !== "object") return null;
  const row = input as Record<string, unknown>;
  const bankName = String(row.bankName ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  const bankHolder = String(row.bankHolder ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  const bankAccount = String(row.bankAccount ?? "").replace(/[^0-9]/g, "").slice(0, 64);
  if (bankName.length < 2 || bankHolder.length < 2 || bankAccount.length < 6) return null;
  return { bankName, bankAccount, bankHolder };
}
