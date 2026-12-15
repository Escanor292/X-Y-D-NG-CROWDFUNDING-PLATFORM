"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Copy, Landmark } from "lucide-react";
import SimulatedPaySteps from "@/components/payment/SimulatedPaySteps";

type TransferInfo = {
  amount: number;
  status: string;
  lineCount?: number;
  lines?: Array<{ title: string; quantity: number; amount: number }>;
  campaignTitle: string | null;
  campaignSlug: string | null;
  transfer: {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
    content: string;
    qrUrl: string;
    branch?: string;
  };
  note: string;
  simulated?: boolean;
  pledgeId?: string;
};

function TransferInner() {
  const params = useSearchParams();
  const pledgeId = params.get("pledge") || "";
  const [data, setData] = useState<TransferInfo | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    if (!pledgeId) {
      setError("Missing contribution code");
      return;
    }
    fetch(`/api/thanh-toan/chuyen-khoan/${encodeURIComponent(pledgeId)}`)
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || "Could not load transfer details");
        setData(body);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Load error"));
  }, [pledgeId]);

  const copy = async (value: string, key: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(""), 1600);
  };

  if (error) {
    return <p className="text-center text-red-600 py-16">{error}</p>;
  }
  if (!data) {
    return <p className="text-center text-gray-500 py-16">Loading transfer details…</p>;
  }

  const rows = [
    ["Bank", data.transfer.bankName, "bank"],
    ["Account number", data.transfer.accountNumber, "stk"],
    ["Account holder", data.transfer.accountHolder, "name"],
    ["Amount", `${data.amount.toLocaleString("vi-VN")}₫`, "amount"],
    ["Content", data.transfer.content, "content"],
  ] as const;

  return (
    <div className="mx-auto max-w-lg space-y-6 px-4 py-10">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <Landmark />
        </div>
        <div>
          <h1 className="text-2xl font-black">Intermediary bank transfer</h1>
          <p className="text-sm text-gray-500">Not transferred directly to the creator</p>
        </div>
      </div>

      {data.lines && data.lines.length > 1 && (
        <div className="rounded-3xl border bg-white p-5 text-sm">
          <div className="mb-2 text-[0.6875rem] font-bold uppercase text-gray-400">Whole cart · {data.lineCount} items</div>
          <ul className="space-y-2">
            {data.lines.map((line, index) => (
              <li key={`${index}-${line.title}`} className="flex items-start justify-between gap-3">
                <span className="text-gray-700">{line.title} × {line.quantity}</span>
                <span className="shrink-0 font-semibold text-gray-900">{line.amount.toLocaleString("vi-VN")}₫</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {data.campaignTitle && (
        <p className="text-sm text-gray-600">
          Campaign:{" "}
          {data.campaignSlug ? (
            <Link href={`/campaigns/${data.campaignSlug}`} className="font-semibold text-emerald-700 hover:underline">
              {data.campaignTitle}
            </Link>
          ) : (
            data.campaignTitle
          )}
        </p>
      )}

      <img
        src={data.transfer.qrUrl}
        alt="VietQR escrow account"
        className="mx-auto w-64 rounded-2xl border bg-white p-2"
      />

      <div className="space-y-2 rounded-3xl border bg-white p-5">
        {rows.map(([label, value, key]) => (
          <div key={key} className="flex items-center justify-between gap-3 border-b border-gray-50 py-2 last:border-0">
            <div>
              <div className="text-[0.6875rem] font-bold uppercase text-gray-400">{label}</div>
              <div className="font-semibold text-gray-900">{value}</div>
            </div>
            <button
              type="button"
              onClick={() => copy(key === "amount" ? String(data.amount) : String(value), key)}
              className="inline-flex items-center gap-1 rounded-xl bg-gray-50 px-3 py-1.5 text-xs font-bold text-gray-600"
            >
              <Copy size={14} />
              {copied === key ? "Copied" : "Copy"}
            </button>
          </div>
        ))}
      </div>

      <p className="text-sm leading-relaxed text-gray-600">{data.note}</p>
      <p className="text-sm leading-relaxed text-gray-600">
        A support certificate or payment receipt is issued and emailed after the marketplace reconciles the money into the intermediary account.
        Log in with the same email to save it in your Library.
      </p>
      <p className="text-xs text-gray-400">
        Current status: {data.status === "PENDING" ? "Waiting for funds in the escrow account" : data.status === "SUCCESS" ? "Payment received" : data.status === "REFUNDED" ? "Refunded" : data.status === "FAILED" ? "Payment failed" : "Reconciling"}.
        Enter the transfer reference exactly so it can be reconciled.
      </p>
      {data.simulated && data.status === "PENDING" && data.pledgeId ? (
        <SimulatedPaySteps pledgeId={data.pledgeId} qrUrl={data.transfer.qrUrl} />
      ) : null}
    </div>
  );
}

export default function BankTransferPage() {
  return (
    <Suspense fallback={<p className="py-16 text-center text-gray-500">Loading…</p>}>
      <TransferInner />
    </Suspense>
  );
}
