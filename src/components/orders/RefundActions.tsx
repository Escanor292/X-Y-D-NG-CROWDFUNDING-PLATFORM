"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, ImagePlus, Landmark, Loader2, RotateCcw, ShieldCheck, ShieldX, X } from "lucide-react";
import { toast } from "sonner";
import { refundStatusLabel } from "@/lib/payment/refund-rules";
import { BANKS, vietQrUrl } from "@/lib/banks";
import SavedAccountSelect, { rememberAccount, type SavedAccount } from "@/components/payment/SavedAccountSelect";

type RefundEvidence = { url: string; kind: "image" | "video" };
type RefundAccount = { bankName: string; accountNumber: string; accountHolder: string };

const ARRIVAL = "Refund request received. The refund will reach the account in 1–2 days.";

async function uploadEvidence(file: File): Promise<RefundEvidence> {
  const video = file.type.startsWith("video/");
  const images = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
  const videos = ["video/mp4", "video/webm", "video/quicktime"];
  if (![...images, ...videos].includes(file.type)) throw new Error("Only JPG, PNG, WEBP, or GIF images, or MP4, WEBM, or MOV videos.");
  if (file.size > (video ? 30 : 5) * 1024 * 1024) throw new Error(video ? "Video max 30MB." : "Images up to 5MB.");
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Could not load file.");
  const url = String(data.secure_url || data.url || "");
  if (!url) throw new Error("The server did not return a file path.");
  return { url, kind: video ? "video" : "image" };
}

function EvidenceList({ items }: { items: RefundEvidence[] }) {
  if (!items.length) return null;
  return (
    <div className="mt-3 grid grid-cols-3 gap-2">
      {items.map((item) => (
        item.kind === "video" ? (
          <video key={item.url} src={item.url} controls className="h-24 w-full rounded-lg bg-black object-cover" />
        ) : (
          <a key={item.url} href={item.url} target="_blank" rel="noreferrer">
            <img src={item.url} alt="" className="h-24 w-full rounded-lg object-cover" />
          </a>
        )
      ))}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  inputMode?: "text" | "numeric";
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[0.6875rem] font-bold uppercase tracking-wide text-slate-500">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-400"
      />
    </label>
  );
}

export default function RefundActions({
  pledgeId,
  refundStatus,
  note,
  evidence,
  payoutAccount,
  amount,
  tipRefund = 0,
  tipRequested = false,
  refundContent,
  isOwner,
  isAdmin,
  canSimulate,
}: {
  pledgeId: string;
  refundStatus: string;
  note?: string | null;
  evidence: RefundEvidence[];
  payoutAccount?: RefundAccount | null;
  amount: number;
  /** Tip plus its VAT, shown as an optional extra the backer can ask back. */
  tipRefund?: number;
  tipRequested?: boolean;
  refundContent: string;
  isOwner: boolean;
  isAdmin: boolean;
  canSimulate: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [reason, setReason] = useState("");
  const [files, setFiles] = useState<RefundEvidence[]>(evidence);
  const [bankPick, setBankPick] = useState("");
  const [otherBank, setOtherBank] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [keepAccount, setKeepAccount] = useState(true);
  const [transferRef, setTransferRef] = useState("");
  const [wantTip, setWantTip] = useState(tipRequested);
  const [busy, setBusy] = useState<string | null>(null);
  const done = refundStatus === "COMPLETED";
  const requested = refundStatus === "REQUESTED";
  const processing = refundStatus === "PROCESSING";
  const inProgress = requested || processing;
  const qrUrl = payoutAccount
    ? vietQrUrl({ ...payoutAccount, amount, content: refundContent })
    : null;
  const pickedBank = bankPick === "other" ? otherBank.trim() : bankPick;

  // One pick from the address book fills all three fields, so the form is short next time.
  const useSavedAccount = (account: SavedAccount) => {
    const known = BANKS.some((bank) => bank.name === account.bankName);
    setBankPick(known ? account.bankName : "other");
    setOtherBank(known ? "" : account.bankName);
    setAccountNumber(account.accountNumber);
    setAccountHolder(account.accountHolder);
  };

  const addFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy("upload");
    try {
      const next = [...files];
      for (const file of Array.from(list).slice(0, 6 - next.length)) {
        next.push(await uploadEvidence(file));
      }
      setFiles(next.slice(0, 6));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load file.");
    } finally {
      setBusy(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const run = async (action: "request" | "approve" | "reject" | "complete" | "simulate") => {
    if (action === "request") {
      if (reason.trim().length < 8) {
        toast.error("Refund reason must be at least 8 characters.");
        return;
      }
      if (files.length === 0) {
        toast.error("Please send at least one photo or video of the item.");
        return;
      }
      if (pickedBank.length < 2 || accountNumber.replace(/[^0-9]/g, "").length < 6 || !accountHolder.trim()) {
        toast.error("Choose a bank (or type its name), then fill in the account number and account holder.");
        return;
      }
    }
    if (action === "complete" && !transferRef.trim()) {
      toast.error("Enter the bank transfer reference shown on your transfer receipt.");
      return;
    }
    setBusy(action);
    try {
      const response = await fetch(`/api/orders/${pledgeId}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reason,
          evidence: files,
          refundAccount: { bankName: pickedBank, accountNumber, accountHolder },
          transferRef,
          includeTip: wantTip,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not issue a refund.");
      toast.success(data.message || ARRIVAL);
      if (action === "request" && keepAccount) {
        // Best effort: a failed save must not hide a refund that already went through.
        await rememberAccount({
          bankName: pickedBank,
          accountNumber,
          accountHolder,
        }).catch(() => undefined);
      }
      setReason("");
      setTransferRef("");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not issue a refund.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Refund</h3>
        <span className={`rounded-full px-2.5 py-1 text-[0.6875rem] font-bold ${
          done ? "bg-emerald-100 text-emerald-800" : inProgress ? "bg-amber-100 text-amber-800" : "bg-white text-slate-600"
        }`}>
          {refundStatusLabel(refundStatus)}
        </span>
      </div>
      {note ? <p className="mt-2 text-xs text-slate-600">{note}</p> : null}
      <EvidenceList items={done || inProgress ? evidence : files} />

      {isAdmin && inProgress ? (
        <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center gap-1.5 text-[0.6875rem] font-bold uppercase tracking-wide text-slate-500">
            <Landmark className="h-3.5 w-3.5" /> Transfer the refund to
          </div>
          {payoutAccount ? (
            <dl className="mt-2 grid gap-1 text-sm text-slate-700">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Bank</dt>
                <dd className="font-semibold">{payoutAccount.bankName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Account number</dt>
                <dd className="font-mono font-semibold">{payoutAccount.accountNumber}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Account holder</dt>
                <dd className="font-semibold">{payoutAccount.accountHolder}</dd>
              </div>
            </dl>
          ) : null}
          {payoutAccount && !qrUrl ? (
            <p className="mt-2 text-[0.6875rem] text-slate-500">
              No VietQR is available for {payoutAccount.bankName}. Transfer to the account above by hand, then paste the
              bank reference.
            </p>
          ) : null}
          {qrUrl ? (
            <div className="mt-3 border-t border-slate-100 pt-3">
              <a href={qrUrl} target="_blank" rel="noreferrer" className="inline-block">
                <img src={qrUrl} alt="Refund VietQR" className="h-48 w-48 rounded-lg border border-slate-100" />
              </a>
              <p className="mt-1 text-[0.6875rem] text-slate-500">
                Scan with a banking app. Amount, account and content {refundContent} are already filled in; every
                Vietnamese bank app reads VietQR, and no fee is charged.
              </p>
            </div>
          ) : null}
          {payoutAccount ? null : (
            <p className="mt-2 text-xs text-slate-600">
              The backer has not provided a bank account for this order yet. Ask them for one before sending money.
            </p>
          )}
        </div>
      ) : null}

      {done ? (
        <p className="mt-2 text-xs text-slate-600">{ARRIVAL}</p>
      ) : requested && !isAdmin ? (
        <p className="mt-2 text-xs text-slate-600">
          Waiting for approval. The money goes to the bank account you entered once an admin confirms it.
        </p>
      ) : processing && !isAdmin ? (
        <p className="mt-2 text-xs text-slate-600">Approved. The refund is on its way to your bank account.</p>
      ) : inProgress ? (
        isAdmin ? (
          <div className="mt-3 space-y-2">
            <Field label="Bank transfer reference" value={transferRef} onChange={setTransferRef} placeholder="e.g. FT26231234567" />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => run("complete")}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
              >
                {busy === "complete" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                Confirm transfer and finish
              </button>
              {requested ? (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => run("reject")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700 disabled:opacity-60"
                >
                  {busy === "reject" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldX className="h-3.5 w-3.5" />}
                  Decline
                </button>
              ) : null}
            </div>
          </div>
        ) : null
      ) : (
        <>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Refund reason, e.g. item damaged (at least 8 characters)"
            className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-400"
            rows={2}
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
              multiple
              className="hidden"
              onChange={(event) => void addFiles(event.target.files)}
            />
            <button
              type="button"
              disabled={busy !== null || files.length >= 6}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-60"
            >
              {busy === "upload" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
              Photos or videos of the item
            </button>
            <span className="text-[0.6875rem] text-slate-400">Up to 6 files. Images 5MB, videos 30MB.</span>
          </div>
          {files.length > 0 && !requested && (
            <div className="mt-2 flex flex-wrap gap-1">
              {files.map((item) => (
                <button
                  key={item.url}
                  type="button"
                  onClick={() => setFiles(files.filter((file) => file.url !== item.url))}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[0.6875rem] text-slate-600"
                >
                  {item.kind === "video" ? "Video" : "Image"} <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          )}
          <div className="mt-3 space-y-2">
            <SavedAccountSelect onPick={useSavedAccount} exclude={payoutAccount?.accountNumber} />
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[0.6875rem] font-bold uppercase tracking-wide text-slate-500">Bank</span>
              <select
                value={bankPick}
                onChange={(event) => setBankPick(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-400"
              >
                <option value="">Choose a bank</option>
                {BANKS.map((bank) => (
                  <option key={bank.bin} value={bank.name}>
                    {bank.name} ({bank.short})
                  </option>
                ))}
                <option value="other">Other bank — type the name</option>
              </select>
            </label>
            {bankPick === "other" ? (
              <Field label="Bank name" value={otherBank} onChange={setOtherBank} placeholder="e.g. KienlongBank" />
            ) : null}
            <Field label="Account number" value={accountNumber} onChange={setAccountNumber} placeholder="0123456789" inputMode="numeric" />
            <div className="sm:col-span-2">
              <Field label="Account holder" value={accountHolder} onChange={setAccountHolder} placeholder="NGUYEN VAN A" />
            </div>
          </div>
          <label className="mt-2 flex items-center gap-2 text-[0.6875rem] text-slate-600">
            <input
              type="checkbox"
              checked={keepAccount}
              onChange={(event) => setKeepAccount(event.target.checked)}
              className="h-3.5 w-3.5 accent-emerald-600"
            />
            Save this account so the next refund needs one pick
          </label>
          {tipRefund > 0 ? (
            <label className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={wantTip}
                disabled={inProgress}
                onChange={(event) => setWantTip(event.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 accent-emerald-600"
              />
              <span>
                Also refund my tip ({new Intl.NumberFormat("vi-VN").format(Math.round(tipRefund))} ₫, VAT included). The tip
                usually stays with the platform; tick this box if you want it back together with the order.
              </span>
            </label>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {isOwner && (refundStatus === "NO_REFUND" || refundStatus === "FAILED") && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => run("request")}
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
              >
                {busy === "request" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                Request a refund
              </button>
            )}
            {isAdmin && (refundStatus === "NO_REFUND" || refundStatus === "FAILED") && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => run("approve")}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
              >
                {busy === "approve" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                Start refund
              </button>
            )}
            {isAdmin && canSimulate && (
              <button type="button" disabled={busy !== null} onClick={() => run("simulate")} className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900 disabled:opacity-60">
                {busy === "simulate" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FlaskConical className="h-3.5 w-3.5" />}
                Simulate refund now
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
