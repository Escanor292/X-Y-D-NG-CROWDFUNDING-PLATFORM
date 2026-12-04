import { bankBinByName } from "@/lib/banks";

export function vnd(n: number) {
  const sign = n < 0 ? "−" : "";
  return sign + new Intl.NumberFormat("vi-VN").format(Math.abs(Math.round(n))) + " ₫";
}

export function vatOfInclusive(amount: number, rate: number) {
  if (rate <= 0) return 0;
  return Math.round((amount * rate) / (1 + rate));
}

export function nowIso() {
  return new Date().toISOString();
}

export function stamp(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function bankBin(bankName: string) {
  return bankBinByName(bankName) || "970436";
}

export function vietqrImage(bankName: string, account: string, amount: number, info: string, owner: string) {
  const bin = bankBin(bankName);
  const acc = account.replace(/\s/g, "");
  const q = new URLSearchParams({
    amount: String(Math.round(amount)),
    addInfo: info.slice(0, 25),
    accountName: owner,
  });
  return `https://img.vietqr.io/image/${bin}-${acc}-compact2.png?${q.toString()}`;
}

