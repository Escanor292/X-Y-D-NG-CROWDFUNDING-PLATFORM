export type BankCreditOutcome = "MATCHED" | "UNDERPAID" | "OVERPAID" | "LATE" | "UNKNOWN" | "DUPLICATE";

export type CreditDecision = {
  success: boolean;
  ignored?: string;
  skipped?: string;
  paid?: number;
  expected?: number;
  pledgeId?: string;
  pledgeIds?: string[];
};

/** How a fully processed webhook is recorded. null means it is not finished and SePay should retry. */
export function classifyIncomingCredit(result: CreditDecision): { outcome: BankCreditOutcome; reviewStatus: "NONE" | "OPEN" } | null {
  if (!result.success) return null;
  if (result.skipped === "duplicate") return { outcome: "DUPLICATE", reviewStatus: "NONE" };
  if (result.ignored === "amount-mismatch") {
    const paid = Number(result.paid);
    const expected = Number(result.expected);
    if (Number.isFinite(paid) && Number.isFinite(expected) && paid < expected) return { outcome: "UNDERPAID", reviewStatus: "OPEN" };
    if (Number.isFinite(paid) && Number.isFinite(expected) && paid > expected) return { outcome: "OVERPAID", reviewStatus: "OPEN" };
    return { outcome: "UNKNOWN", reviewStatus: "OPEN" };
  }
  if (result.ignored === "not-pending") return { outcome: "LATE", reviewStatus: "OPEN" };
  if (result.ignored === "no-code" || result.ignored === "no-pledge") return { outcome: "UNKNOWN", reviewStatus: "OPEN" };
  if (result.ignored) return { outcome: "UNKNOWN", reviewStatus: "NONE" };
  if (result.skipped === "already-settled" || result.pledgeId || result.pledgeIds) {
    return { outcome: "MATCHED", reviewStatus: "NONE" };
  }
  return { outcome: "UNKNOWN", reviewStatus: "NONE" };
}
