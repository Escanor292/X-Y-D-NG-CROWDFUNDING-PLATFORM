/**
 * Refund rules. This does not touch the bank — a real payout is still done by hand.
 *
 * 1. The supporter requests a refund on a paid order.
 * 2. If admin approves, the ledger is refunded; if admin rejects, it goes back to not refunded.
 * 3. Admin can also refund directly when a campaign fails or is canceled, or when one order needs handling.
 * 4. Simulation runs only when simulation mode is on or the order is SIM-. The ledger is refunded immediately, with no bank call.
 */

export type RefundStatusName = "NO_REFUND" | "REQUESTED" | "PROCESSING" | "COMPLETED" | "FAILED";

export interface RefundGate {
  status: string;
  refundStatus: string;
  transactionId?: string | null;
}

export function isSimulatedPledge(transactionId: string | null | undefined) {
  const id = transactionId || "";
  return id.startsWith("SIM-") || id.startsWith("SIM:");
}

export function canRequestRefund(pledge: RefundGate) {
  return pledge.status === "SUCCESS" && (pledge.refundStatus === "NO_REFUND" || pledge.refundStatus === "FAILED");
}

export function canReviewRefund(pledge: RefundGate) {
  return pledge.status === "SUCCESS" && pledge.refundStatus === "REQUESTED";
}

export function canCompleteRefund(pledge: RefundGate, allowProcessing = false) {
  return (
    pledge.status === "SUCCESS" &&
    pledge.refundStatus !== "COMPLETED" &&
    (allowProcessing || pledge.refundStatus !== "PROCESSING")
  );
}

export function canSimulateRefund(pledge: RefundGate, simulationOn: boolean) {
  return (simulationOn || isSimulatedPledge(pledge.transactionId)) && canCompleteRefund(pledge);
}

export function refundStatusLabel(status: string) {
  switch (status) {
    case "REQUESTED":
      return "Refund request sent";
    case "PROCESSING":
      return "Refunding";
    case "COMPLETED":
      return "Refunded";
    case "FAILED":
      return "Refund failed; you can try again";
    default:
      return "Not refunded";
  }
}
