"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, ArrowUpRight, Clock, Landmark, Loader2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { formatVND } from "@/lib/utils";
import { BANKS } from "@/lib/banks";
import SavedAccountSelect, { rememberAccount, type SavedAccount } from "@/components/payment/SavedAccountSelect";
import type { PayoutBalance } from "@/lib/payout/payout-rules";
import {
  MIN_PAYOUT_AMOUNT as MIN_PAYOUT,
  PAYOUT_STATUS_LABEL,
  PAYOUT_STATUS_TONE,
  personNamesMatch,
  type PayoutRequestView,
} from "@/lib/payout/payout-types";

export default function PayoutClient({
  balance,
  requests,
  kycName,
}: {
  balance: PayoutBalance;
  requests: PayoutRequestView[];
  kycName?: string | null;
}) {
  const router = useRouter();
  const { locale } = useI18n();
  const vi = locale === "vi";
  // VI is the default language: runtime strings pick one variant here instead of a dictionary lookup.
  const t = (viText: string, enText: string) => (vi ? viText : enText);
  const MSG = {
    createFailed: t("Không tạo được yêu cầu rút tiền.", "Could not create the withdrawal request."),
    cancelFailed: t("Không hủy được yêu cầu.", "Could not cancel the request."),
    requested: t("Đã gửi yêu cầu rút tiền.", "Withdrawal requested."),
    cancelled: t("Đã hủy yêu cầu rút tiền.", "Withdrawal cancelled."),
  };
  const [amount, setAmount] = useState(balance.withdrawable >= MIN_PAYOUT ? balance.withdrawable : 0);
  const [bankName, setBankName] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [bankHolder, setBankHolder] = useState("");
  const [note, setNote] = useState("");
  const [keepAccount, setKeepAccount] = useState(true);
  // One key per attempt: a retry of the same request cannot create a second withdrawal.
  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);

  // After a request the server sends a smaller balance; never leave an amount that is now too high.
  useEffect(() => {
    setAmount((current) => Math.min(current, balance.withdrawable));
  }, [balance.withdrawable]);

  // Banks reject a transfer whose holder is a different person, so warn before the admin pays.
  const holderMismatch =
    bankHolder.trim().length >= 2 && Boolean(kycName) && !personNamesMatch(bankHolder, kycName);

  const useSavedAccount = (account: SavedAccount) => {
    setBankName(account.bankName);
    setBankAccount(account.accountNumber);
    setBankHolder(account.accountHolder);
  };

  const submit = async () => {
    if (balance.withdrawable < MIN_PAYOUT) {
      toast.error(
        t(
          `Bạn cần ít nhất ${formatVND(MIN_PAYOUT)} tiền đã giải ngân để rút.`,
          `You need at least ${formatVND(MIN_PAYOUT)} of released earnings to withdraw.`,
        ),
      );
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/creator/payout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          bank: { bankName, bankAccount, bankHolder },
          note,
          requestKey,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || MSG.createFailed);
      toast.success(data.message || MSG.requested);
      if (keepAccount) {
        await rememberAccount({
          bankName,
          accountNumber: bankAccount,
          accountHolder: bankHolder,
        }).catch(() => undefined);
      }
      setRequestKey(crypto.randomUUID());
      setNote("");
      setAmount(0);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : MSG.createFailed);
    } finally {
      setBusy(false);
    }
  };

  // A slow review must never trap the creator's balance: a waiting request can be withdrawn.
  const cancelRequest = async (request: PayoutRequestView) => {
    const confirmed = window.confirm(
      t(
        `Hủy yêu cầu rút ${request.id}? Tiền vẫn nằm trong ví của bạn.`,
        `Cancel withdrawal ${request.id}? The money stays in your wallet.`,
      ),
    );
    if (!confirmed) return;
    setBusy(true);
    try {
      const response = await fetch("/api/creator/payout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", id: request.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || MSG.cancelFailed);
      toast.success(data.message || MSG.cancelled);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : MSG.cancelFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 px-4 pb-20 pt-28 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-8">
        <Link href="/dashboard/creator" className="flex items-center gap-1 text-xs font-bold text-pgreen hover:underline">
          <ArrowLeft size={14} /> Back to dashboard
        </Link>

        <div>
          <h1 className="font-display text-3xl font-black text-gray-900">Wallet &amp; payouts</h1>
          <p className="mt-1 text-sm text-gray-500">
            Money leaves escrow only after delivery or the 7-day protection window. Withdrawals are transferred by the platform
            team to the bank account you enter below.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-800 p-7 text-white shadow-lg">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-100">
              <Wallet size={16} /> Withdrawable now
            </p>
            <p className="mt-2 text-3xl font-black">{formatVND(balance.withdrawable)}</p>
            <p className="mt-2 text-[0.6875rem] text-emerald-100/80">
              {t(
                `Đã giải ngân ${formatVND(balance.netEarned)}, đã trừ phí nền tảng ${formatVND(balance.platformFee)}.`,
                `Released ${formatVND(balance.netEarned)} after the ${formatVND(balance.platformFee)} platform fee.`,
              )}
            </p>
          </div>

          <div className="rounded-3xl border border-gray-100 bg-white p-7 shadow-soft">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700">
              <Clock size={16} /> Held in escrow
            </p>
            <p className="mt-2 text-3xl font-black text-gray-900">{formatVND(balance.heldInEscrow)}</p>
            <p className="mt-2 text-[0.6875rem] text-gray-400">Orders that are packing or inside the 7-day protection window.</p>
          </div>

          <div className="rounded-3xl border border-gray-100 bg-white p-7 shadow-soft">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700">
              <Landmark size={16} /> Already transferred
            </p>
            <p className="mt-2 text-3xl font-black text-gray-900">{formatVND(balance.totalPaid)}</p>
            <p className="mt-2 text-[0.6875rem] text-gray-400">
              {balance.totalPending > 0
                ? t(
                    `${formatVND(balance.totalPending)} đang chờ duyệt.`,
                    `${formatVND(balance.totalPending)} is waiting for approval.`,
                  )
                : "No request is waiting."}
            </p>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-5 rounded-3xl border border-gray-100 bg-white p-8 shadow-soft lg:col-span-2">
            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
              <ArrowUpRight className="text-pgreen" size={20} /> Request a bank transfer
            </h2>

            <label className="block space-y-1">
              <span className="text-[0.6875rem] font-bold uppercase tracking-wide text-gray-500">Amount (VND)</span>
              <input
                type="number"
                min={MIN_PAYOUT}
                max={balance.withdrawable}
                value={amount}
                onChange={(event) => setAmount(Number(event.target.value))}
                className="w-full rounded-2xl border border-gray-200 p-3 text-lg font-black outline-none focus:border-pgreen"
              />
              <span className="mt-1 flex flex-wrap gap-2">
                {Array.from(new Set([MIN_PAYOUT, 500_000, 1_000_000, balance.withdrawable])).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={preset > balance.withdrawable || preset <= 0}
                    onClick={() => setAmount(preset)}
                    className="rounded-lg bg-slate-100 px-3 py-1 text-[0.6875rem] font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-40"
                  >
                    {preset === balance.withdrawable ? t("Tất cả", "Everything") : formatVND(preset)}
                  </button>
                ))}
              </span>
            </label>

            <SavedAccountSelect onPick={useSavedAccount} />

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-[0.6875rem] font-bold uppercase tracking-wide text-gray-500">Bank</span>
                <input
                  value={bankName}
                  onChange={(event) => setBankName(event.target.value)}
                  list="payout-banks"
                  placeholder="e.g. Vietcombank"
                  className="w-full rounded-xl border border-gray-200 p-3 text-xs font-medium outline-none focus:border-pgreen"
                />
                <datalist id="payout-banks">
                  {BANKS.map((bank) => (
                    <option key={bank.bin} value={bank.name} />
                  ))}
                </datalist>
                <span className="block text-[0.625rem] text-gray-400">
                  Pick a bank from the list so the admin can scan a pre-filled VietQR for this payout.
                </span>
              </label>
              <label className="block space-y-1">
                <span className="text-[0.6875rem] font-bold uppercase tracking-wide text-gray-500">Account number</span>
                <input
                  value={bankAccount}
                  onChange={(event) => setBankAccount(event.target.value)}
                  placeholder="0123456789"
                  inputMode="numeric"
                  className="w-full rounded-xl border border-gray-200 p-3 font-mono text-xs font-bold outline-none focus:border-pgreen"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[0.6875rem] font-bold uppercase tracking-wide text-gray-500">Account holder</span>
              <input
                value={bankHolder}
                onChange={(event) => setBankHolder(event.target.value.toUpperCase())}
                placeholder="NGUYEN VAN A"
                className={`w-full rounded-xl border p-3 text-xs font-bold outline-none focus:border-pgreen ${
                  holderMismatch ? "border-amber-300 bg-amber-50/50" : "border-gray-200"
                }`}
              />
              {holderMismatch ? (
                <span className="block rounded-lg bg-amber-50 px-2 py-1.5 text-[0.625rem] font-bold text-amber-900">
                  {t(
                    `Khác với tên KYC của bạn (${kycName}). Ngân hàng có thể từ chối lệnh chuyển — hãy dùng đúng tên chủ tài khoản.`,
                    `This differs from your KYC name (${kycName}). The bank may reject the transfer — use the exact account holder name.`,
                  )}
                </span>
              ) : kycName ? (
                <span className="block text-[0.625rem] text-gray-400">
                  {t("Tên KYC của bạn:", "Your KYC name:")} {kycName}
                </span>
              ) : null}
            </label>

            <label className="flex items-center gap-2 text-[0.6875rem] font-semibold text-gray-600">
              <input
                type="checkbox"
                checked={keepAccount}
                onChange={(event) => setKeepAccount(event.target.checked)}
                className="h-3.5 w-3.5 accent-pgreen"
              />
              {t("Lưu tài khoản này cho lần rút sau", "Save this account for the next withdrawal")}
            </label>

            <label className="block space-y-1">
              <span className="text-[0.6875rem] font-bold uppercase tracking-wide text-gray-500">Note (optional)</span>
              <input
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Anything the finance team should know"
                className="w-full rounded-xl border border-gray-200 p-3 text-xs outline-none focus:border-pgreen"
              />
            </label>

            <button
              type="button"
              disabled={busy || balance.withdrawable < MIN_PAYOUT || amount < MIN_PAYOUT || amount > balance.withdrawable}
              onClick={() => void submit()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-pgreen py-3.5 text-sm font-bold text-white shadow-md transition hover:brightness-105 disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Send withdrawal request
            </button>
          </div>

          <div className="space-y-4 rounded-3xl border border-amber-200/80 bg-amber-50/70 p-6 text-xs text-amber-950">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-amber-900">
              <AlertCircle size={16} /> How the money moves
            </h3>
            <ul className="list-disc space-y-2.5 pl-4 leading-relaxed">
              <li>Escrow releases each order after delivery is confirmed, or 7 days after the carrier hand-off with no open report.</li>
              <li>The platform fee of each campaign is deducted once, when the money is released.</li>
              <li>
                {t(
                  `Mức rút tối thiểu là ${formatVND(MIN_PAYOUT)}. Quản trị viên chuyển tiền và ghi lại mã giao dịch.`,
                  `Requests need at least ${formatVND(MIN_PAYOUT)}. An admin transfers the money and records the bank reference.`,
                )}
              </li>
              <li>Cash-on-delivery orders are settled with the carrier directly, so they are not part of this balance.</li>
              <li>A pending request is subtracted from your balance, so the same money cannot be requested twice.</li>
            </ul>
          </div>
        </div>

        <div className="space-y-4 rounded-3xl border border-gray-100 bg-white p-6 shadow-soft">
          <h2 className="text-base font-bold text-gray-900">Withdrawal history</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-xs">
              <thead className="border-b border-gray-100 bg-slate-50 font-bold uppercase tracking-wider text-gray-400">
                <tr>
                  <th className="p-3">Request</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Bank account</th>
                  <th className="p-3">Created</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Bank reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {requests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">
                      No withdrawal yet.
                    </td>
                  </tr>
                ) : (
                  requests.map((request) => (
                    <tr key={request.id}>
                      <td className="p-3 font-mono font-bold text-slate-800">{request.id}</td>
                      <td className="p-3 font-black text-slate-900">{formatVND(request.amount)}</td>
                      <td className="p-3 font-medium text-slate-700">
                        {request.bankName} • {request.bankAccount}
                      </td>
                      <td className="p-3 text-gray-500">{new Date(request.createdAt).toLocaleDateString("vi-VN")}</td>
                      <td className="p-3">
                        <span className={`rounded-full px-2 py-0.5 text-[0.625rem] font-bold ${PAYOUT_STATUS_TONE[request.status] || "bg-slate-100 text-slate-700"}`}>
                          {PAYOUT_STATUS_LABEL[request.status] || request.status}
                        </span>
                        {request.status === "PENDING" ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void cancelRequest(request)}
                            className="ml-2 text-[0.625rem] font-bold text-rose-600 underline-offset-2 hover:underline disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        ) : null}
                      </td>
                      <td className="p-3 font-mono text-gray-600">{request.transferRef || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
