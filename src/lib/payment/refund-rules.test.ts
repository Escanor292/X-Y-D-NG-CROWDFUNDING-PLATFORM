import { describe, expect, it } from "@jest/globals";
import {
  canCompleteRefund,
  canRequestRefund,
  canReviewRefund,
  canSimulateRefund,
  isSimulatedPledge,
} from "./refund-rules";

describe("refund rules", () => {
  const paid = { status: "SUCCESS", refundStatus: "NO_REFUND", transactionId: "TUTE-1" };

  it("lets a paid pledge request a refund once", () => {
    expect(canRequestRefund(paid)).toBe(true);
    expect(canRequestRefund({ ...paid, refundStatus: "REQUESTED" })).toBe(false);
    expect(canRequestRefund({ ...paid, status: "PENDING" })).toBe(false);
    expect(canRequestRefund({ ...paid, refundStatus: "FAILED" })).toBe(true);
  });

  it("only reviews a requested refund and never completes twice", () => {
    expect(canReviewRefund({ ...paid, refundStatus: "REQUESTED" })).toBe(true);
    expect(canReviewRefund(paid)).toBe(false);
    expect(canCompleteRefund(paid)).toBe(true);
    expect(canCompleteRefund({ ...paid, refundStatus: "COMPLETED" })).toBe(false);
    expect(canCompleteRefund({ ...paid, refundStatus: "PROCESSING" })).toBe(false);
  });

  it("simulates only for simulation mode or a SIM pledge", () => {
    expect(isSimulatedPledge("SIM-abc")).toBe(true);
    expect(canSimulateRefund(paid, false)).toBe(false);
    expect(canSimulateRefund(paid, true)).toBe(true);
    expect(canSimulateRefund({ ...paid, transactionId: "SIM-abc" }, false)).toBe(true);
    expect(canSimulateRefund({ ...paid, refundStatus: "COMPLETED" }, true)).toBe(false);
  });
});
