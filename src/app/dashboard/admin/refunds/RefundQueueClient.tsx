"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  ExternalLink,
  Landmark,
  Loader2,
  QrCode,
  RotateCcw,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { formatVND } from "@/lib/utils";
import { refundTransferContent, vietQrUrl } from "@/lib/banks";
import type { RefundQueueData, RefundQueueRow } from "@/lib/payment/refund-queue";

const TABS = [
  { value: "REQUESTED", vi: "Chờ duyệt", en: "Waiting for review" },
  { value: "PROCESSING", vi: "Chờ chuyển khoản", en: "Ready to transfer" },
  { value: "COMPLETED", vi: "Đã hoàn tiền", en: "Refunded" },
] as const;

const TONE: Record<string, string> = {
  REQUESTED: "bg-amber-100 text-amber-900",
  PROCESSING: "bg-sky-100 text-sky-900",
  COMPLETED: "bg-emerald-100 text-emerald-900",
};

export default function RefundQueueClient({ initialData }: { initialData: RefundQueueData }) {
  const { locale } = useI18n();
  const vi = locale === "vi";
  const t = (viText: string, enText: string) => (vi ? viText : enText);
  const router = useRouter();
  const [rows, setRows] = useState(initialData.rows);
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("REQUESTED");
  const [busy, setBusy] = useState<string | null>(null);
  const [refs, setRefs] = useState<Record<string, string>>({});
  const [openQr, setOpenQr] = useState<string | null>(null);
  const [withTip, setWithTip] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(initialData.rows.filter((row) => row.tipRequested).map((row) => [row.id, true])),
  );

  /** Goods plus shipping by default; the tip is added only when the admin ticks the box. */
  const dueOf = (row: RefundQueueRow) => row.amount + (withTip[row.id] ? (row.tipRefund || 0) : 0);

  const counts = useMemo(
    () => ({
      REQUESTED: rows.filter((row) => row.refundStatus === "REQUESTED").length,
      PROCESSING: rows.filter((row) => row.refundStatus === "PROCESSING").length,
      COMPLETED: rows.filter((row) => row.refundStatus === "COMPLETED").length,
    }),
    [rows],
  );

  const pendingAmount = useMemo(
    () =>
      rows
        .filter((row) => row.refundStatus === "REQUESTED" || row.refundStatus === "PROCESSING")
        .reduce((sum, row) => sum + row.amount, 0),
    [rows],
  );

  const visible = rows.filter((row) => row.refundStatus === tab);

  const act = async (row: RefundQueueRow, action: "approve" | "reject" | "complete", note?: string) => {
    setBusy(`${row.id}:${action}`);
    try {
      const response = await fetch(`/api/orders/${row.id}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reason: note || "",
          transferRef: refs[row.id] || "",
          includeTip: withTip[row.id] === true,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          data.error || t("Không cập nhật được yêu cầu hoàn tiền.", "Could not update the refund request."),
        );
      }

      if (action === "reject") {
        setRows((current) => current.filter((item) => item.id !== row.id));
      } else {
        setRows((current) =>
          current.map((item) =>
            item.id === row.id
              ? {
                  ...item,
                  refundStatus: action === "complete" ? "COMPLETED" : "PROCESSING",
                  transferRef: action === "complete" ? (refs[row.id] || "").trim() : "",
                  refundedAt: action === "complete" ? new Date().toISOString() : item.refundedAt,
                }
              : item,
          ),
        );
      }
      toast.success(data.message || t("Đã cập nhật yêu cầu hoàn tiền.", "Refund request updated."));
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t("Không cập nhật được yêu cầu hoàn tiền.", "Could not update the refund request."),
      );
    } finally {
      setBusy(null);
    }
  };

  const reject = (row: RefundQueueRow) => {
    const reason = window
      .prompt(
        t(
          "Vì sao từ chối yêu cầu hoàn tiền này? Người ủng hộ sẽ đọc lý do này.",
          "Why is this refund rejected? The backer reads this reason.",
        ),
      )
      ?.trim();
    if (reason === undefined) return;
    if (reason.length < 4) {
      toast.error(t("Nhập lý do ngắn gọn trước khi từ chối.", "Enter a short reason before rejecting."));
      return;
    }
    void act(row, "reject", reason);
  };

  const complete = (row: RefundQueueRow) => {
    if ((refs[row.id] || "").trim().length < 4) {
      toast.error(t("Nhập mã giao dịch ngân hàng trước khi xác nhận.", "Enter the bank reference before confirming."));
      return;
    }
    const ok = window.confirm(
      t(
        "Chỉ xác nhận sau khi tiền đã thực sự rời tài khoản trung gian. Tiếp tục?",
        "Confirm only after the money has really left the escrow account. Continue?",
      ),
    );
    if (!ok) return;
    void act(row, "complete");
  };

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t("Đã sao chép số tài khoản.", "Account number copied."));
    } catch {
      toast.error(t("Không sao chép được; hãy chọn văn bản thủ công.", "Could not copy; select the text instead."));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 p-6 md:p-8">
      <div className="mx-auto max-w-6xl space-y-7">
        <div>
          <h1 className="font-display text-3xl font-black text-gray-900">
            {t("Yêu cầu hoàn tiền", "Refund requests")}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-gray-500">
            {t(
              "Duyệt yêu cầu, chuyển tiền bằng ứng dụng ngân hàng tới tài khoản người ủng hộ, rồi ghi mã giao dịch để khép sổ. Nền tảng chưa gửi hoàn tiền tự động qua SePay.",
              "Approve a request, transfer the money to the backer with your banking app, then record the bank reference so the books close. Refunds are not sent automatically through SePay yet.",
            )}
          </p>
        </div>

        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            {t(
              "Hoàn tiền đang ở chế độ thủ công: hệ thống chỉ đảo sổ sau khi admin xác nhận đã chuyển khoản. Không bấm xác nhận trước khi tiền rời tài khoản.",
              "Refunds use the manual rail: the ledger is only reversed after an admin confirms the bank transfer. Do not confirm before the money leaves the escrow account.",
            )}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label={t("Chờ duyệt", "Waiting for review")} value={counts.REQUESTED} tone="text-amber-700" />
          <Stat label={t("Chờ chuyển khoản", "Ready to transfer")} value={counts.PROCESSING} tone="text-sky-700" />
          <Stat
            label={t("Tổng tiền đang chờ", "Amount waiting")}
            value={formatVND(pendingAmount)}
            tone="text-slate-900"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {TABS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setTab(option.value)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                tab === option.value
                  ? "bg-slate-900 text-white"
                  : "border border-gray-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {t(option.vi, option.en)} ({counts[option.value]})
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {visible.length === 0 ? (
            <p className="rounded-2xl border border-gray-100 bg-white p-10 text-center text-sm text-gray-400 shadow-soft">
              {t("Không có yêu cầu nào trong mục này.", "Nothing in this tab.")}
            </p>
          ) : (
            visible.map((row) => {
              const qr =
                row.account && (row.refundStatus === "REQUESTED" || row.refundStatus === "PROCESSING")
                  ? vietQrUrl({
                      ...row.account,
                      amount: dueOf(row),
                      content: refundTransferContent(row.id),
                    })
                  : null;

              return (
                <article key={row.id} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-soft">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-500">
                          {row.id.length > 14 ? `${row.id.slice(0, 14)}…` : row.id}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[0.625rem] font-bold ${TONE[row.refundStatus] || "bg-slate-100 text-slate-700"}`}>
                          {t(
                            row.refundStatus === "REQUESTED"
                              ? "Chờ duyệt"
                              : row.refundStatus === "PROCESSING"
                                ? "Chờ chuyển khoản"
                                : "Đã hoàn tiền",
                            row.refundStatus === "REQUESTED"
                              ? "Waiting for review"
                              : row.refundStatus === "PROCESSING"
                                ? "Ready to transfer"
                                : "Refunded",
                          )}
                        </span>
                        <span className="text-[0.6875rem] text-gray-400">
                          {new Date(row.updatedAt).toLocaleString(vi ? "vi-VN" : "en-US")}
                        </span>
                      </div>

                      <p className="mt-1 text-lg font-black text-slate-900">{formatVND(dueOf(row))}</p>
                      {row.tipRefund > 0 ? (
                        <p className="text-[0.6875rem] text-slate-500">
                          {withTip[row.id]
                            ? t(`Gồm tip ${formatVND(row.tipRefund)}`, `Includes tip ${formatVND(row.tipRefund)}`)
                            : row.tipRequested
                              ? t(
                                  `Người ủng hộ xin hoàn cả tip ${formatVND(row.tipRefund)} — đang bỏ chọn`,
                                  `Backer asked for the tip back ${formatVND(row.tipRefund)} — currently excluded`,
                                )
                              : t(`Chưa gồm tip ${formatVND(row.tipRefund)}`, `Tip not included ${formatVND(row.tipRefund)}`)}
                        </p>
                      ) : null}
                      <p className="text-xs text-gray-600">
                        {row.backerName}
                        {row.backerEmail ? ` · ${row.backerEmail}` : ""}
                      </p>
                      {row.campaignTitle ? (
                        <p className="mt-0.5 text-xs text-gray-500">{row.campaignTitle}</p>
                      ) : null}

                      {row.reason ? (
                        <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[0.6875rem] text-slate-600">
                          {t("Lý do: ", "Reason: ")}
                          {row.reason}
                        </p>
                      ) : null}

                      {row.evidence.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {row.evidence.map((item) =>
                            item.kind === "video" ? (
                              <video
                                key={item.url}
                                src={item.url}
                                controls
                                className="h-20 w-28 rounded-lg bg-black object-cover"
                              />
                            ) : (
                              <a key={item.url} href={item.url} target="_blank" rel="noreferrer">
                                <img src={item.url} alt="" className="h-20 w-28 rounded-lg object-cover" />
                              </a>
                            ),
                          )}
                        </div>
                      ) : null}

                      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <div className="flex items-center gap-1.5 text-[0.6875rem] font-bold uppercase tracking-wide text-slate-500">
                          <Landmark className="h-3.5 w-3.5" />
                          {t("Tài khoản nhận tiền", "Refund account")}
                        </div>
                        {row.account ? (
                          <dl className="mt-2 grid gap-1 text-sm text-slate-700">
                            <div className="flex justify-between gap-3">
                              <dt className="text-slate-500">{t("Ngân hàng", "Bank")}</dt>
                              <dd className="font-semibold">{row.account.bankName}</dd>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <dt className="text-slate-500">{t("Số tài khoản", "Account number")}</dt>
                              <dd className="flex items-center gap-1.5 font-mono font-semibold">
                                {row.account.accountNumber}
                                <button
                                  type="button"
                                  onClick={() => void copy(row.account!.accountNumber)}
                                  className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                                  title={t("Sao chép", "Copy")}
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                              </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                              <dt className="text-slate-500">{t("Chủ tài khoản", "Account holder")}</dt>
                              <dd className="font-semibold">{row.account.accountHolder}</dd>
                            </div>
                          </dl>
                        ) : (
                          <p className="mt-1 text-xs text-gray-500">
                            {t(
                              "Hồ sơ này chưa có thông tin nhận tiền. Hãy liên hệ người ủng hộ trước khi chuyển.",
                              "No payout account on this request. Contact the backer before transferring.",
                            )}
                          </p>
                        )}

                        {qr && (row.refundStatus === "PROCESSING" || openQr === row.id) ? (
                          <div className="mt-3 flex flex-wrap items-start gap-4 border-t border-slate-200 pt-3">
                            <a href={qr} target="_blank" rel="noreferrer">
                              <img src={qr} alt="VietQR" className="h-44 w-44 rounded-lg border border-slate-200 bg-white" />
                            </a>
                            <div className="text-[0.6875rem] text-slate-500">
                              <p className="font-semibold text-slate-700">
                                {t("Nội dung chuyển khoản", "Transfer content")}
                              </p>
                              <p className="mt-0.5 font-mono text-xs text-slate-800">{refundTransferContent(row.id)}</p>
                              <p className="mt-2 max-w-xs">
                                {t(
                                  "Quét bằng ứng dụng ngân hàng: số tiền, tài khoản và nội dung đã được điền sẵn.",
                                  "Scan with a banking app: amount, account and content are filled in.",
                                )}
                              </p>
                            </div>
                          </div>
                        ) : null}
                      </div>

                      {row.refundStatus === "COMPLETED" ? (
                        <p className="mt-2 text-[0.6875rem] text-emerald-700">
                          {t("Đã hoàn lúc ", "Refunded ")}
                          {row.refundedAt ? new Date(row.refundedAt).toLocaleString(vi ? "vi-VN" : "en-US") : "—"}
                          {row.transferRef ? ` · ${t("Mã giao dịch", "Bank ref")}: ${row.transferRef}` : ""}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex w-full flex-col gap-2 sm:w-64">
                      <Link
                        href={`/don-hang/${row.id}`}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        {t("Mở đơn hàng", "Open order")}
                      </Link>

                      {row.refundStatus === "REQUESTED" ? (
                        <>
                          <button
                            type="button"
                            disabled={busy !== null}
                            onClick={() => void act(row, "approve")}
                            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                          >
                            {busy === `${row.id}:approve` ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            {t("Duyệt hoàn tiền", "Approve refund")}
                          </button>
                          <button
                            type="button"
                            disabled={busy !== null}
                            onClick={() => reject(row)}
                            className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 px-4 py-2 text-xs font-bold text-rose-700 disabled:opacity-50"
                          >
                            {busy === `${row.id}:reject` ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <X className="h-3.5 w-3.5" />
                            )}
                            {t("Từ chối", "Reject")}
                          </button>
                        </>
                      ) : null}

                      {row.refundStatus === "PROCESSING" ? (
                        <>
                          {row.tipRefund > 0 ? (
                            <label className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[0.6875rem] font-semibold text-slate-700">
                              <input
                                type="checkbox"
                                checked={withTip[row.id] === true}
                                onChange={(event) =>
                                  setWithTip((current) => ({ ...current, [row.id]: event.target.checked }))
                                }
                                className="mt-0.5 h-3.5 w-3.5 accent-emerald-600"
                              />
                              <span>
                                {t(
                                  `Hoàn cả tip ${formatVND(row.tipRefund)} (tip vốn thuộc nền tảng, chỉ hoàn khi được duyệt riêng)`,
                                  `Refund the tip too ${formatVND(row.tipRefund)} (the tip belongs to the platform; pay it back only as an exception)`,
                                )}
                              </span>
                            </label>
                          ) : null}
                          {qr ? (
                            <button
                              type="button"
                              onClick={() => setOpenQr(openQr === row.id ? null : row.id)}
                              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              {openQr === row.id ? t("Ẩn QR", "Hide QR") : "VietQR"}
                            </button>
                          ) : null}
                          <input
                            value={refs[row.id] || ""}
                            onChange={(event) =>
                              setRefs((current) => ({ ...current, [row.id]: event.target.value }))
                            }
                            placeholder={t("Mã giao dịch ngân hàng", "Bank transfer ref")}
                            className="w-full rounded-xl border border-gray-200 px-3 py-2 font-mono text-[0.6875rem] outline-none focus:border-pgreen"
                          />
                          <button
                            type="button"
                            disabled={busy !== null}
                            onClick={() => complete(row)}
                            className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                          >
                            {busy === `${row.id}:complete` ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <RotateCcw className="h-3.5 w-3.5" />
                            )}
                            {t("Xác nhận đã chuyển", "Confirm transferred")}
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number | string; tone: string }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-soft">
      <p className="text-[0.6875rem] font-bold uppercase tracking-wide text-gray-400">{label}</p>
      <p className={`mt-1 text-2xl font-black ${tone}`}>{value}</p>
    </div>
  );
}
