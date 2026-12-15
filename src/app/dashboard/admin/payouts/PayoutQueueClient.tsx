"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Landmark, Loader2, QrCode, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { formatVND } from "@/lib/utils";
import { payoutTransferContent, vietQrUrl } from "@/lib/banks";
import { PAYOUT_STATUS_LABEL, PAYOUT_STATUS_TONE, type PayoutRequestView } from "@/lib/payout/payout-types";

const TABS = [
  { value: "PENDING", vi: "Đang chờ", en: "Waiting" },
  { value: "APPROVED", vi: "Đã duyệt", en: "Approved" },
  { value: "PAID", vi: "Đã chuyển tiền", en: "Transferred" },
  { value: "REJECTED", vi: "Bị từ chối", en: "Rejected" },
  { value: "CANCELLED", vi: "Đã hủy", en: "Cancelled" },
  { value: "ALL", vi: "Tất cả", en: "All" },
];

/** Money can only be sent while a request is waiting or already approved. */
function isTransferable(status: string) {
  return status === "PENDING" || status === "APPROVED";
}

export default function PayoutQueueClient({ initialPayouts }: { initialPayouts: PayoutRequestView[] }) {
  const { locale } = useI18n();
  const vi = locale === "vi";
  // VI is the default language: runtime strings pick one variant here instead of a dictionary lookup.
  const t = (viText: string, enText: string) => (vi ? viText : enText);
  const [payouts, setPayouts] = useState(initialPayouts);
  const [tab, setTab] = useState("PENDING");
  const [busy, setBusy] = useState<string | null>(null);
  const [refs, setRefs] = useState<Record<string, string>>({});
  const [openQr, setOpenQr] = useState<string | null>(null);

  const rows = useMemo(
    () => (tab === "ALL" ? payouts : payouts.filter((payout) => payout.status === tab)),
    [payouts, tab],
  );

  const act = async (payout: PayoutRequestView, action: "approve" | "reject" | "mark-paid", note?: string) => {
    setBusy(`${payout.id}:${action}`);
    try {
      const response = await fetch("/api/admin/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: payout.id, action, transferRef: refs[payout.id], note }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(data.error || t("Không cập nhật được yêu cầu giải ngân.", "Could not update the payout."));
      setPayouts((current) =>
        current.map((row) =>
          row.id === payout.id
            ? {
                ...row,
                ...data.request,
                // The API answers without the creator join, so keep what the queue already knows.
                creatorName: row.creatorName,
                creatorEmail: row.creatorEmail,
                kycName: row.kycName,
                nameMatchesKyc: row.nameMatchesKyc,
              }
            : row,
        ),
      );
      toast.success(data.message || t("Đã cập nhật yêu cầu giải ngân.", "Payout updated."));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("Không cập nhật được yêu cầu giải ngân.", "Could not update the payout."),
      );
    } finally {
      setBusy(null);
    }
  };

  // A rejection the creator cannot understand only produces a support ticket, so ask for the reason.
  const reject = (payout: PayoutRequestView) => {
    const reason = window
      .prompt(t("Vì sao từ chối yêu cầu rút này? Người gây quỹ sẽ đọc lý do này.", "Why is this withdrawal rejected? The creator reads this reason."))
      ?.trim();
    if (reason === undefined) return;
    if (reason.length < 4) {
      toast.error(t("Nhập lý do ngắn gọn trước khi từ chối.", "Enter a short reason before rejecting."));
      return;
    }
    void act(payout, "reject", reason);
  };

  return (
    <div className="min-h-screen bg-slate-50/60 p-6 md:p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <div>
          <h1 className="font-display text-3xl font-black text-gray-900">
            {t("Giải ngân cho người gây quỹ", "Creator payouts")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t(
              "Duyệt yêu cầu rút, chuyển tiền bằng ứng dụng ngân hàng, rồi ghi lại mã giao dịch để sổ sách khép kín.",
              "Approve a withdrawal, transfer the money with your banking app, then record the bank reference so the books close.",
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {TABS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setTab(option.value)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                tab === option.value ? "bg-slate-900 text-white" : "border border-gray-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {t(option.vi, option.en)}
              {option.value !== "ALL" ? ` (${payouts.filter((payout) => payout.status === option.value).length})` : ""}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {rows.length === 0 ? (
            <p className="rounded-2xl border border-gray-100 bg-white p-10 text-center text-sm text-gray-400 shadow-soft">
              {t("Không có yêu cầu nào trong mục này.", "Nothing in this tab.")}
            </p>
          ) : (
            rows.map((payout) => (
              <div key={payout.id} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-soft">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500">{payout.id}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[0.625rem] font-bold ${PAYOUT_STATUS_TONE[payout.status] || "bg-slate-100 text-slate-700"}`}>
                        {PAYOUT_STATUS_LABEL[payout.status] || payout.status}
                      </span>
                      <span className="text-[0.6875rem] text-gray-400">
                        {new Date(payout.createdAt).toLocaleString("vi-VN")}
                      </span>
                    </div>
                    <p className="mt-1 text-lg font-black text-slate-900">{formatVND(payout.amount)}</p>
                    <p className="text-xs text-gray-600">
                      {payout.creatorName || payout.creatorId}
                      {payout.creatorEmail ? ` · ${payout.creatorEmail}` : ""}
                    </p>
                    <p className="mt-1 flex items-start gap-1.5 text-xs font-semibold text-slate-700">
                      <Landmark size={13} className="mt-0.5 shrink-0" />
                      <span className="min-w-0 break-words">
                        {payout.bankName} · <span className="font-mono">{payout.bankAccount}</span> · {payout.bankHolder}
                      </span>
                    </p>
                    {payout.nameMatchesKyc === false ? (
                      <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1.5 text-[0.6875rem] font-bold text-amber-900">
                        {t("Tên chủ tài khoản không khớp KYC", "Account holder does not match KYC")}
                        {payout.kycName ? ` (${payout.kycName})` : t(" (chưa có KYC)", " (no KYC on file)")}
                        {t(" — hãy kiểm tra với người gây quỹ trước khi chuyển.", " — check with the creator before transferring.")}
                      </p>
                    ) : null}
                    {payout.note ? (
                      <p className="mt-1 text-[0.6875rem] text-gray-500">
                        {t("Ghi chú: ", "Note: ")}
                        {payout.note}
                      </p>
                    ) : null}
                    {payout.transferRef ? (
                      <p className="mt-1 font-mono text-[0.6875rem] text-emerald-700">
                        {t("Mã giao dịch ngân hàng: ", "Bank ref: ")}
                        {payout.transferRef}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto">
                    {isTransferable(payout.status) ? (
                      <button
                        type="button"
                        onClick={() => setOpenQr(openQr === payout.id ? null : payout.id)}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        {openQr === payout.id ? t("Ẩn QR", "Hide QR") : "VietQR"}
                      </button>
                    ) : null}

                    {payout.status === "PENDING" ? (
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => void act(payout, "approve")}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                      >
                        {busy === `${payout.id}:approve` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                        {t("Duyệt", "Approve")}
                      </button>
                    ) : null}

                    {payout.status === "APPROVED" ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          value={refs[payout.id] || ""}
                          onChange={(event) => setRefs((current) => ({ ...current, [payout.id]: event.target.value }))}
                          placeholder={t("Mã giao dịch ngân hàng", "Bank transfer ref")}
                          className="w-full rounded-xl border border-gray-200 px-3 py-2 font-mono text-[0.6875rem] outline-none focus:border-pgreen sm:w-40"
                        />
                        <button
                          type="button"
                          disabled={busy !== null || (refs[payout.id] || "").trim().length < 4}
                          onClick={() => void act(payout, "mark-paid")}
                          className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                        >
                          {busy === `${payout.id}:mark-paid` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : t("Đánh dấu đã trả", "Mark paid")}
                        </button>
                      </div>
                    ) : null}

                    {isTransferable(payout.status) ? (
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => reject(payout)}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 px-4 py-2 text-xs font-bold text-rose-700 disabled:opacity-50"
                      >
                        {busy === `${payout.id}:reject` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
                        {t("Từ chối", "Reject")}
                      </button>
                    ) : null}
                  </div>
                </div>

                {openQr === payout.id && isTransferable(payout.status) ? <PayoutQr payout={payout} /> : null}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/** VietQR for one payout: scanning it fills in the amount, the account and the reference. */
function PayoutQr({ payout }: { payout: PayoutRequestView }) {
  const { locale } = useI18n();
  const vi = locale === "vi";
  const t = (viText: string, enText: string) => (vi ? viText : enText);
  const content = payoutTransferContent(payout.id);
  const qr = vietQrUrl({
    bankName: payout.bankName,
    accountNumber: payout.bankAccount,
    accountHolder: payout.bankHolder,
    amount: payout.amount,
    content,
  });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success(t("Đã sao chép nội dung chuyển khoản.", "Transfer content copied."));
    } catch {
      toast.error(t("Không sao chép được; hãy chọn văn bản thủ công.", "Could not copy; select the text instead."));
    }
  };

  return (
    <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
      {qr ? (
        <img
          src={qr}
          alt={`VietQR ${payout.bankName} ${payout.bankAccount}`}
          width={176}
          height={176}
          className="h-44 w-44 shrink-0 rounded-xl border border-white bg-white object-contain"
        />
      ) : (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[0.6875rem] font-semibold text-amber-900 sm:w-44">
          {t(
            `VietQR không nhận diện “${payout.bankName}”. Hãy chuyển khoản thủ công bằng thông tin tài khoản ở trên.`,
            `VietQR does not recognise “${payout.bankName}”. Transfer manually with the account details above.`,
          )}
        </p>
      )}

      <div className="min-w-0 space-y-1 text-xs text-slate-700">
        <p className="text-base font-black text-slate-900">{formatVND(payout.amount)}</p>
        <p className="font-semibold">
          {payout.bankName} · <span className="font-mono">{payout.bankAccount}</span>
        </p>
        <p>{payout.bankHolder}</p>
        <p className="flex flex-wrap items-center gap-2">
          <span>{t("Nội dung chuyển khoản:", "Transfer content:")}</span>
          <span className="rounded-lg bg-white px-2 py-1 font-mono font-bold text-slate-900">{content}</span>
          <button
            type="button"
            onClick={() => void copy()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 font-bold text-slate-600 transition hover:bg-white"
          >
            <Copy size={12} /> {t("Sao chép", "Copy")}
          </button>
        </p>
        <p className="text-[0.6875rem] text-slate-500">
          {t(
            "Quét bằng ứng dụng ngân hàng; số tiền và nội dung đã được điền sẵn.",
            "Scan with a banking app; the amount and reference are already filled in.",
          )}
        </p>
      </div>
    </div>
  );
}
