/**
 * The one bank list used by the app: VietQR BINs, refund QR, and the payment picker.
 *
 * `img.vietqr.io` is the bank consortium's own QR service, so a QR here costs nothing and the
 * transfer it produces is an ordinary bank transfer — no gateway fee, no contract.
 */
export type Bank = { bin: string; name: string; short: string };

export const BANKS: Bank[] = [
  { bin: "970436", name: "Vietcombank", short: "VCB" },
  { bin: "970415", name: "VietinBank", short: "CTG" },
  { bin: "970418", name: "BIDV", short: "BIDV" },
  { bin: "970422", name: "MB Bank", short: "MB" },
  { bin: "970407", name: "Techcombank", short: "TCB" },
  { bin: "970416", name: "ACB", short: "ACB" },
  { bin: "970423", name: "TPBank", short: "TPB" },
  { bin: "970432", name: "VPBank", short: "VPB" },
  { bin: "970405", name: "Agribank", short: "AGR" },
  { bin: "970403", name: "Sacombank", short: "STB" },
  { bin: "970441", name: "VIB", short: "VIB" },
  { bin: "970448", name: "OCB", short: "OCB" },
  { bin: "970443", name: "SHB", short: "SHB" },
  { bin: "970431", name: "Eximbank", short: "EIB" },
  { bin: "970426", name: "MSB", short: "MSB" },
  { bin: "970449", name: "LPBank", short: "LPB" },
];

const ALIASES: Array<[string, string]> = [
  ["vietcombank", "970436"],
  ["vcb", "970436"],
  ["vietinbank", "970415"],
  ["vietin", "970415"],
  ["bidv", "970418"],
  ["mb bank", "970422"],
  ["mbbank", "970422"],
  ["techcombank", "970407"],
  ["tcb", "970407"],
  ["acb", "970416"],
  ["tpbank", "970423"],
  ["vpbank", "970432"],
  ["agribank", "970405"],
  ["sacombank", "970403"],
  ["stb", "970403"],
  ["vib", "970441"],
  ["ocb", "970448"],
  ["shb", "970443"],
  ["eximbank", "970431"],
  ["msb", "970426"],
  ["lpbank", "970449"],
  ["lpb", "970449"],
];

/** BIN for a bank name typed by hand or picked from the list; `null` when unrecognised. */
export function bankBinByName(bankName: string): string | null {
  const name = String(bankName || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!name) return null;
  const exact = BANKS.find((bank) => bank.name.toLowerCase() === name);
  if (exact) return exact.bin;
  const alias = ALIASES.find(([key]) => name.includes(key));
  return alias?.[1] || null;
}

/**
 * Pre-filled VietQR image: amount, account and transfer content are baked in, so scanning with a
 * banking app produces the exact transfer without typing anything. `null` when the bank name is
 * unknown to VietQR or the account looks unusable, so callers can fall back to a manual transfer.
 */
export function vietQrUrl(params: {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  amount: number;
  content: string;
}) {
  const bin = bankBinByName(params.bankName);
  const account = params.accountNumber.replace(/[^0-9]/g, "");
  const amount = Math.round(params.amount);
  if (!bin || account.length < 6 || amount <= 0) return null;
  const query = new URLSearchParams({
    amount: String(amount),
    addInfo: params.content.slice(0, 25),
    accountName: params.accountHolder,
  });
  return `https://img.vietqr.io/image/${bin}-${account}-compact2.png?${query.toString()}`;
}

/** Eight readable characters of an id, used to recognise a transfer on a bank statement. */
function compactId(id: string, from: "head" | "tail") {
  const clean = id.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return from === "head" ? clean.slice(0, 8) : clean.slice(-8);
}

/** Transfer content that ties a refund to its order when the admin reads the bank statement. */
export function refundTransferContent(pledgeId: string) {
  return `HOAN TUTE ${compactId(pledgeId, "head")}`;
}

/** Transfer content that ties a creator payout to its request on the bank statement. */
export function payoutTransferContent(id: string) {
  return `TUTE PAYOUT ${compactId(id, "tail")}`;
}
