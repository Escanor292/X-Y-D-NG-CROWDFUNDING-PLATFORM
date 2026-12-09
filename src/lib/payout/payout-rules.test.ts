import { describe, expect, it } from "@jest/globals";
import { personNamesMatch } from "./payout-types";
import {
  MIN_PAYOUT_AMOUNT,
  cleanPayoutBank,
  isPayoutEligiblePledge,
  splitPayoutPledges,
  summarizeLegacyWithdrawals,
  summarizePayout,
  validatePayoutAmount,
  type PayoutPledgeInput,
} from "./payout-rules";

function pledge(overrides: Partial<PayoutPledgeInput> = {}): PayoutPledgeInput {
  return {
    status: "SUCCESS",
    refundStatus: "NO_REFUND",
    accountingAmount: 1_000_000,
    amount: 1_000_000,
    depositAmount: 0,
    cancellationFeeAmount: 0,
    isCashOnDelivery: false,
    accountingReversedAt: null,
    fulfillmentStatus: "DELIVERED",
    campaignId: "campaign-a",
    feeRate: 0.08,
    ...overrides,
  };
}

describe("payout rules", () => {
  it("charges the fee of every order and keeps escrow money out of the balance", () => {
    const balance = summarizePayout({
      rows: [
        { campaignId: "a", feeRate: 0.08, released: 10_000_000, fee: 800_000 },
        { campaignId: "a", feeRate: 0.08, released: 5_000_000, fee: 400_000 },
        { campaignId: "b", feeRate: 0.1, released: 2_000_000, fee: 200_000 },
      ],
      paid: 0,
      pending: 0,
      heldInEscrow: 3_000_000,
    });

    expect(balance.grossReleased).toBe(17_000_000);
    expect(balance.platformFee).toBe(1_400_000);
    expect(balance.netEarned).toBe(15_600_000);
    expect(balance.heldInEscrow).toBe(3_000_000);
    expect(balance.withdrawable).toBe(15_600_000);
  });

  it("never lets a fee take more than the money it is charged on", () => {
    const balance = summarizePayout({
      rows: [{ campaignId: "a", feeRate: 0.08, released: 100_000, fee: 500_000 }],
      paid: 0,
      pending: 0,
    });

    expect(balance.platformFee).toBe(100_000);
    expect(balance.netEarned).toBe(0);
    expect(balance.withdrawable).toBe(0);
  });

  it("counts legacy wallet withdrawals once and skips demo simulation rows", () => {
    const split = summarizeLegacyWithdrawals([
      { amount: 300_000, outcome: "PAYOUT_PENDING", rawPayload: JSON.stringify({ userId: "creator-1" }) },
      { amount: 200_000, outcome: "WITHDRAWAL_COMPLETED", rawPayload: null },
      { amount: 1_500_000, outcome: "PAYOUT_COMPLETED", rawPayload: JSON.stringify({ isSimulated: true }) },
    ]);

    expect(split).toEqual({ paid: 200_000, pending: 300_000 });
  });

  it("subtracts paid and pending requests and never goes below zero", () => {
    const balance = summarizePayout({
      rows: [{ campaignId: "a", feeRate: 0.08, released: 1_000_000, fee: 80_000 }],
      paid: 900_000,
      pending: 500_000,
    });

    expect(balance.netEarned).toBe(920_000);
    expect(balance.withdrawable).toBe(0);
  });

  it("strips the amount down to whole dong and refuses anything outside the balance", () => {
    expect(validatePayoutAmount("100000.6", 10_000_000)).toEqual({ ok: true, amount: 100_001 });
    expect(validatePayoutAmount(0, 10_000_000).ok).toBe(false);
    expect(validatePayoutAmount(-5, 10_000_000).ok).toBe(false);
    expect(validatePayoutAmount(MIN_PAYOUT_AMOUNT - 1, 10_000_000).ok).toBe(false);
    expect(validatePayoutAmount(10_000_001, 10_000_000).ok).toBe(false);
    expect(validatePayoutAmount(MIN_PAYOUT_AMOUNT, 10_000_000)).toEqual({
      ok: true,
      amount: MIN_PAYOUT_AMOUNT,
    });
  });

  it("refuses a half-filled bank account and keeps only digits in the account number", () => {
    expect(cleanPayoutBank(null)).toBeNull();
    expect(cleanPayoutBank({ bankName: "Vietcombank" })).toBeNull();
    expect(cleanPayoutBank({ bankName: "Vietcombank", bankAccount: "123", bankHolder: "NGUYEN VAN A" })).toBeNull();

    const clean = cleanPayoutBank({
      bankName: "  Vietcombank  ",
      bankAccount: "0123 456 789",
      bankHolder: "  nguyen   van  a ",
    });
    expect(clean).toEqual({
      bankName: "Vietcombank",
      bankAccount: "0123456789",
      bankHolder: "nguyen van a",
    });
  });

  it("counts released money and keeps an unpaid order in escrow", () => {
    const { rows, heldInEscrow } = splitPayoutPledges([
      pledge({ accountingAmount: 5_000_000 }),
      pledge({ accountingAmount: 0, amount: 2_000_000 }),
    ]);

    expect(rows).toEqual([{ campaignId: "campaign-a", feeRate: 0.08, released: 5_000_000, fee: 400_000 }]);
    expect(heldInEscrow).toBe(2_000_000);
  });

  it("drops a fully refunded order, whichever field marks the refund", () => {
    const byStatus = splitPayoutPledges([
      pledge({ status: "REFUNDED", refundStatus: "REFUNDED", accountingAmount: 5_000_000 }),
    ]);
    const byFlag = splitPayoutPledges([pledge({ refundStatus: "REFUNDED", accountingAmount: 5_000_000 })]);

    expect(byStatus.rows).toHaveLength(0);
    expect(byStatus.heldInEscrow).toBe(0);
    expect(byFlag.rows).toHaveLength(0);
    expect(byFlag.heldInEscrow).toBe(0);
  });

  it("drops an order whose accounting was reversed or whose delivery failed", () => {
    const reversed = splitPayoutPledges([
      pledge({ accountingAmount: 5_000_000, accountingReversedAt: new Date("2026-01-01") }),
    ]);
    const failed = splitPayoutPledges([
      pledge({ accountingAmount: 5_000_000, fulfillmentStatus: "DELIVERY_FAILED" }),
    ]);
    const cancelledHeld = splitPayoutPledges([pledge({ accountingAmount: 0, amount: 3_000_000, fulfillmentStatus: "CANCELED" })]);

    expect(reversed.rows).toHaveLength(0);
    expect(heldInEscrow(reversed)).toBe(0);
    expect(failed.rows).toHaveLength(0);
    expect(heldInEscrow(failed)).toBe(0);
    expect(cancelledHeld.rows).toHaveLength(0);
    expect(cancelledHeld.heldInEscrow).toBe(0);
  });

  it("only a successful, non-refunded, non-reversed order is eligible", () => {
    expect(isPayoutEligiblePledge(pledge())).toBe(true);
    expect(isPayoutEligiblePledge(pledge({ status: "PENDING" }))).toBe(false);
    expect(isPayoutEligiblePledge(pledge({ status: "REFUNDED" }))).toBe(false);
    expect(isPayoutEligiblePledge(pledge({ refundStatus: null }))).toBe(true);
    expect(isPayoutEligiblePledge(pledge({ refundStatus: "PENDING_REFUND" }))).toBe(false);
    expect(isPayoutEligiblePledge(pledge({ accountingReversedAt: new Date() }))).toBe(false);
    expect(isPayoutEligiblePledge(pledge({ fulfillmentStatus: "RETURNED" }))).toBe(false);
    expect(isPayoutEligiblePledge(pledge({ fulfillmentStatus: "SHIPPED" }))).toBe(true);
  });

  it("pays only the online deposit of a cash-on-delivery order and charges the fee on the whole order", () => {
    const { rows, heldInEscrow } = splitPayoutPledges([
      pledge({ isCashOnDelivery: true, amount: 1_000_000, depositAmount: 300_000, accountingAmount: 1_000_000 }),
    ]);
    const balance = summarizePayout({ rows, paid: 0, pending: 0, heldInEscrow });

    expect(rows).toEqual([{ campaignId: "campaign-a", feeRate: 0.08, released: 300_000, fee: 80_000 }]);
    expect(balance.netEarned).toBe(220_000);
  });

  it("caps the cash-on-delivery fee at the deposit the platform actually holds", () => {
    const { rows } = splitPayoutPledges([
      pledge({ isCashOnDelivery: true, amount: 1_000_000, depositAmount: 50_000, accountingAmount: 1_000_000 }),
    ]);
    const balance = summarizePayout({ rows, paid: 0, pending: 0 });

    expect(balance.platformFee).toBe(50_000);
    expect(balance.netEarned).toBe(0);
  });

  it("keeps a cash-on-delivery deposit in escrow until the order is delivered", () => {
    const waiting = splitPayoutPledges([
      pledge({ isCashOnDelivery: true, amount: 1_000_000, depositAmount: 300_000, accountingAmount: 0 }),
    ]);
    const plainCod = splitPayoutPledges([
      pledge({ isCashOnDelivery: true, amount: 1_000_000, accountingAmount: 1_000_000, depositAmount: 0 }),
    ]);

    expect(waiting.rows).toHaveLength(0);
    expect(waiting.heldInEscrow).toBe(300_000);
    // Pay-on-delivery money never reaches the platform, so nothing is owed or held.
    expect(plainCod.rows).toHaveLength(0);
    expect(plainCod.heldInEscrow).toBe(0);
  });

  it("pays the forfeited deposit of a buyer cancellation and charges the fee on it", () => {
    const { rows, heldInEscrow } = splitPayoutPledges([
      pledge({
        status: "REFUNDED",
        refundStatus: "REQUESTED",
        fulfillmentStatus: "CANCELED",
        isCashOnDelivery: true,
        amount: 1_000_000,
        depositAmount: 300_000,
        accountingAmount: 200_000,
        cancellationFeeAmount: 200_000,
      }),
    ]);
    const balance = summarizePayout({ rows, paid: 0, pending: 0, heldInEscrow });

    expect(rows).toEqual([{ campaignId: "campaign-a", feeRate: 0.08, released: 200_000, fee: 16_000 }]);
    expect(balance.netEarned).toBe(184_000);
  });

  it("adds post-campaign shop orders and charges the fee of the campaign behind the reward", () => {
    const { rows } = splitPayoutPledges([
      pledge({ campaignId: null, accountingAmount: 1_000_000, feeRate: 0.1 }),
      pledge({ campaignId: null, accountingAmount: 2_000_000, feeRate: 0 }),
    ]);
    const balance = summarizePayout({ rows, paid: 0, pending: 0 });

    expect(rows).toHaveLength(2);
    expect(balance.grossReleased).toBe(3_000_000);
    // 10% on the first shop order, 8% (default) on the second.
    expect(balance.platformFee).toBe(100_000 + 160_000);
    expect(balance.netEarned).toBe(3_000_000 - balance.platformFee);
  });

  it("matches a bank holder to the KYC name regardless of accents, case and spacing", () => {
    expect(personNamesMatch("NGUYEN VAN A", "Nguyễn Văn A")).toBe(true);
    expect(personNamesMatch("  nguyễn   văn   a ", "NGUYEN VAN A")).toBe(true);
    expect(personNamesMatch("Đặng Thị Hà", "DANG THI HA")).toBe(true);
    expect(personNamesMatch("Nguyen-Van-A", "Nguyen Van A")).toBe(true);
    expect(personNamesMatch("TRAN THI B", "Nguyễn Văn A")).toBe(false);
    expect(personNamesMatch("", "Nguyễn Văn A")).toBe(false);
    expect(personNamesMatch(null, null)).toBe(false);
  });
});

function heldInEscrow(result: { heldInEscrow: number }) {
  return result.heldInEscrow;
}
