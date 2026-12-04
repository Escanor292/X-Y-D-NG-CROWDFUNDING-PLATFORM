"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatVND } from "@/lib/utils";

type Row = {
  id: string;
  sepayId: string;
  amount: number;
  expectedAmount: number | null;
  content: string | null;
  transferCode: string | null;
  pledgeId: string | null;
  checkoutGroupId: string | null;
  outcome: string;
  reviewStatus: string;
  createdAt: string;
};

const OUTCOME: Record<string, string> = {
  UNDERPAID: "Insufficient funds",
  OVERPAID: "Cash over",
  LATE: "Payment arrived after the order was canceled",
  UNKNOWN: "No matching order",
  MATCHED: "Match",
  DUPLICATE: "Duplicate submission",
};

export default function AdminBankTransfersPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");

  async function load() {
    const response = await fetch("/api/admin/bank-transactions?review=OPEN");
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Could not load queue");
      return;
    }
    setRows(data.transactions || []);
    setError("");
  }

  useEffect(() => { load(); }, []);

  async function markReviewed(id: string) {
    await fetch(`/api/admin/bank-transactions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewStatus: "REVIEWED" }),
    });
    await load();
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-8">
      <Link href="/dashboard/admin" className="text-sm font-semibold text-pgreen">Back to dashboard</Link>
      <h1 className="mt-3 font-display text-4xl font-black text-dblue">Bank transfers to process</h1>
      <p className="mt-2 text-sm text-gray-600">Short, over, late, or unmatched to an order. Orders do not reopen on their own. Refund manually, then mark as resolved.</p>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      <div className="mt-6 space-y-4">
        {rows.length === 0 && <p className="rounded-3xl bg-cream p-6 text-sm text-gray-600">Nothing pending.</p>}
        {rows.map((row) => (
          <article key={row.id} className="rounded-4xl border border-gray-100 bg-white p-5">
            <p className="text-xs font-black uppercase tracking-wider text-amber-700">{OUTCOME[row.outcome] || row.outcome}</p>
            <p className="mt-2 text-lg font-black text-gray-900">{formatVND(row.amount)}{row.expectedAmount != null ? ` · order ${formatVND(row.expectedAmount)}` : ""}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">{row.content || "No content"}</p>
            <p className="mt-2 text-xs text-gray-500">
              {row.transferCode || "No code"} · {new Date(row.createdAt).toLocaleString("vi-VN")}
              {row.pledgeId ? ` · order ${row.pledgeId}` : ""}
            </p>
            <button type="button" onClick={() => markReviewed(row.id)} className="mt-3 rounded-2xl border border-dblue/20 px-4 py-2 text-sm font-bold text-dblue">Mark as processed</button>
          </article>
        ))}
      </div>
    </main>
  );
}
