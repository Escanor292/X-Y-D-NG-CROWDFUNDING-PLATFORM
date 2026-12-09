import { describe, expect, it } from "@jest/globals";
import { bankBinByName, payoutTransferContent, refundTransferContent, vietQrUrl } from "./banks";

describe("banks", () => {
  it("finds a BIN by name, including short aliases", () => {
    expect(bankBinByName("Vietcombank")).toBe("970436");
    expect(bankBinByName("mb bank")).toBe("970422");
    expect(bankBinByName("  Techcombank  ")).toBe("970407");
    expect(bankBinByName("Ngân hàng không tồn tại")).toBeNull();
    expect(bankBinByName("")).toBeNull();
  });

  it("builds a pre-filled VietQR with amount, account and content", () => {
    const url = vietQrUrl({
      bankName: "Vietcombank",
      accountNumber: "0123 456 789",
      accountHolder: "NGUYEN VAN A",
      amount: 1_500_000,
      content: "TUTE PAYOUT K2A1B2C3",
    });

    expect(url).toContain("https://img.vietqr.io/image/970436-0123456789-compact2.png?");
    expect(url).toContain("amount=1500000");
    expect(url).toContain("accountName=NGUYEN+VAN+A");
    expect(url).toContain("addInfo=TUTE+PAYOUT+K2A1B2C3");
  });

  it("returns null instead of a broken QR", () => {
    const base = {
      bankName: "Vietcombank",
      accountNumber: "0123456789",
      accountHolder: "NGUYEN VAN A",
      amount: 100_000,
      content: "TUTE PAYOUT ABCD1234",
    };

    expect(vietQrUrl({ ...base, bankName: "Ngân hàng lạ" })).toBeNull();
    expect(vietQrUrl({ ...base, accountNumber: "123" })).toBeNull();
    expect(vietQrUrl({ ...base, amount: 0 })).toBeNull();
  });

  it("writes short transfer content that fits the QR field", () => {
    expect(refundTransferContent("PL-9f2c1a7b3d4e5f60")).toBe("HOAN TUTE PL9F2C1A");
    expect(payoutTransferContent("PO-M4X8K2-A1B2C3")).toBe("TUTE PAYOUT K2A1B2C3");
    expect(payoutTransferContent("PO-M4X8K2-A1B2C3").length).toBeLessThanOrEqual(25);
  });
});
