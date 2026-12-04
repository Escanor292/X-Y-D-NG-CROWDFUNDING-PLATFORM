export const BILLING_INTERVALS = ["WEEK", "MONTH", "QUARTER", "YEAR"] as const;

export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export const MAX_ACTIVE_TIERS = 16;

const DAY = 24 * 60 * 60 * 1000;

export function isBillingInterval(value: unknown): value is BillingInterval {
  return typeof value === "string" && (BILLING_INTERVALS as readonly string[]).includes(value);
}

export function normalizeInterval(value: unknown): BillingInterval {
  return isBillingInterval(value) ? value : "MONTH";
}

export function intervalUnit(interval: BillingInterval) {
  switch (interval) {
    case "WEEK":
      return "week";
    case "QUARTER":
      return "quarter";
    case "YEAR":
      return "year";
    default:
      return "month";
  }
}

export function addBillingPeriod(from: Date, interval: BillingInterval) {
  const next = new Date(from.getTime());
  if (interval === "WEEK") {
    next.setDate(next.getDate() + 7);
    return next;
  }
  const months = interval === "YEAR" ? 12 : interval === "QUARTER" ? 3 : 1;
  const day = next.getDate();
  next.setMonth(next.getMonth() + months);
  if (next.getDate() < day) next.setDate(0);
  return next;
}

export function renewLeadMs(interval: BillingInterval) {
  switch (interval) {
    case "WEEK":
      return 2 * DAY;
    case "QUARTER":
      return 14 * DAY;
    case "YEAR":
      return 30 * DAY;
    default:
      return 7 * DAY;
  }
}

export function remindBeforeMs(interval: BillingInterval) {
  switch (interval) {
    case "WEEK":
      return 1 * DAY;
    case "QUARTER":
      return 7 * DAY;
    case "YEAR":
      return 14 * DAY;
    default:
      return 3 * DAY;
  }
}

export function graceMs(interval: BillingInterval) {
  switch (interval) {
    case "WEEK":
      return 2 * DAY;
    case "QUARTER":
      return 14 * DAY;
    case "YEAR":
      return 30 * DAY;
    default:
      return 7 * DAY;
  }
}
