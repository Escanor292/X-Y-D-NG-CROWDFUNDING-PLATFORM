/**
 * How much money goes back to a supporter.
 *
 * Rules from the owner:
 * - The goods value is refunded in full. For a prepaid order that is `accountingAmount`, or
 *   `amount` while the ledger has not credited the order yet. A cash-on-delivery order only
 *   ever held the online deposit, so the platform refunds that deposit, never the goods value
 *   the carrier collected.
 * - The tip is not refunded by default: it is the supporter's extra gift to the platform,
 *   booked as platform revenue, so it stays even when the order is reversed. An admin can ask
 *   for it back on a case-by-case basis with `{ includeTip: true }`, which then also returns the
 *   10% VAT charged on that tip.
 * - The shipping fee is only spent once the parcel reaches the carrier. An order cancelled
 *   before that is refunded together with its shipping fee.
 */

const money = (value: unknown) => {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
};

/** Statuses that mean the parcel left the creator and reached the carrier. */
export const CARRIER_FULFILLMENT_STATUSES = [
  "SHIPPED",
  "DELIVERED",
  "DELIVERY_FAILED",
  "RETURN_REQUESTED",
  "RETURNED",
] as const;

export type RefundablePledge = {
  accountingAmount: unknown;
  amount: unknown;
  shippingFee?: unknown;
  tipAmount?: unknown;
  vatAmount?: unknown;
  paidAmount?: unknown;
  depositAmount?: unknown;
  isCashOnDelivery?: boolean | null;
  handedToCarrierAt?: Date | null;
  fulfillmentStatus?: string | null;
};

export type RefundOptions = { includeTip?: boolean };

export function reachedCarrier(pledge: RefundablePledge) {
  if (pledge.handedToCarrierAt) return true;
  return CARRIER_FULFILLMENT_STATUSES.includes(
    (pledge.fulfillmentStatus || "") as (typeof CARRIER_FULFILLMENT_STATUSES)[number],
  );
}

/** Goods value the platform actually holds; the tip is deliberately left out. */
export function goodsAmount(pledge: RefundablePledge) {
  if (pledge.isCashOnDelivery) {
    const deposit = money(pledge.depositAmount);
    if (deposit > 0) return deposit;
    return Math.max(0, Math.min(money(pledge.paidAmount), money(pledge.amount)));
  }
  return money(pledge.accountingAmount) || money(pledge.amount);
}

export function shippingRefund(pledge: RefundablePledge) {
  if (pledge.isCashOnDelivery) return 0;
  if (reachedCarrier(pledge)) return 0;
  return Math.max(0, money(pledge.shippingFee));
}

/** Tip plus the VAT charged on it; only paid back when an admin explicitly asks. */
export function tipRefund(pledge: RefundablePledge) {
  return Math.max(0, money(pledge.tipAmount) + money(pledge.vatAmount));
}

export function refundableAmount(pledge: RefundablePledge, options: RefundOptions = {}) {
  const tip = options.includeTip ? tipRefund(pledge) : 0;
  return Math.round(goodsAmount(pledge) + shippingRefund(pledge) + tip);
}

type SettledPledge = RefundablePledge & { refundAmount?: unknown; accountingReversedAt?: Date | null };

/**
 * The amount a cancellation or return already settled, or null when nothing was settled yet.
 *
 * `refundAmount` can legitimately be 0 (the cancellation fee used up the whole refund), so a
 * plain `refundAmount || refundableAmount(...)` would quietly refund the full goods value again.
 * `accountingReversedAt` marks that settlement has run.
 */
export function settledRefundAmount(pledge: SettledPledge): number | null {
  const stored = money(pledge.refundAmount);
  if (stored > 0 || pledge.accountingReversedAt) return stored;
  return null;
}
