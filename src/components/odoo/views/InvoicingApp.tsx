"use client";

import { useState } from "react";
import {
  Receipt,
  Landmark,
  CheckCircle,
  BookOpen,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  Scale,
} from "lucide-react";
import type { OdooInvoice, OdooTransaction, OdooJournalEntry } from "../types";
import { vnd } from "@/lib/odoo/money";

interface Props {
  invoices: OdooInvoice[];
  transactions: OdooTransaction[];
  journalEntries?: OdooJournalEntry[];
  totalRevenue?: number;
  totalPurchaseExpense?: number;
  searchQuery: string;
  activeSubTab: string;
}

export function InvoicingApp({
  invoices,
  transactions,
  journalEntries = [],
  totalRevenue = 0,
  totalPurchaseExpense = 0,
  searchQuery,
  activeSubTab,
}: Props) {
  const [tab, setTab] = useState<"invoices" | "journal" | "pnl" | "bank">(
    activeSubTab === "journal"
      ? "journal"
      : activeSubTab === "pnl"
      ? "pnl"
      : activeSubTab === "bank"
      ? "bank"
      : "invoices"
  );

  const filteredInvoices = invoices.filter((inv) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.backerName.toLowerCase().includes(q) ||
      inv.campaignTitle.toLowerCase().includes(q)
    );
  });

  const filteredTransactions = transactions.filter((tx) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return tx.content.toLowerCase().includes(q);
  });

  const filteredJournals = journalEntries.filter((je) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return je.entryNumber.toLowerCase().includes(q) || je.ref.toLowerCase().includes(q);
  });

  const totalInvoiceAmount = invoices.reduce(
    (sum, inv) => sum + Number(inv.totalAmount || 0),
    0
  );

  const grossProfit = Math.max(0, totalRevenue - totalPurchaseExpense);
  const estimatedTax = Math.round(totalRevenue * 0.08);
  const netIncome = grossProfit - estimatedTax;

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Financial KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Recognized revenue
          </div>
          <div className="mt-1 text-2xl font-bold text-pgreen">
            {vnd(totalRevenue)}
          </div>
          <div className="mt-1 text-xs text-gray-500">{invoices.length} invoices issued</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Purchase cost (COGS)
          </div>
          <div className="mt-1 text-2xl font-bold text-gray-900">
            {vnd(totalPurchaseExpense)}
          </div>
          <div className="mt-1 text-xs text-gray-500">From stock-in purchase orders</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Estimated gross profit
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-600">
            {vnd(grossProfit)}
          </div>
          <div className="mt-1 text-xs text-emerald-700 flex items-center gap-1">
            <TrendingUp className="h-3 w-3" /> Margin ~{totalRevenue > 0 ? Math.round((grossProfit / totalRevenue) * 100) : 0}%
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            VietQR escrow account
          </div>
          <div className="mt-1 text-base font-bold text-gray-900 truncate">CONG TY TUTE FUND</div>
          <div className="mt-1 text-xs text-emerald-600 font-medium flex items-center gap-1">
            <CheckCircle className="h-3 w-3" /> Auto reconciliation
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2.5 rounded-xl border border-gray-200 shadow-sm">
        <button
          onClick={() => setTab("invoices")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
            tab === "invoices"
              ? "bg-pgreen text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          <Receipt className="h-3.5 w-3.5" />
          <span>Customer invoices ({invoices.length})</span>
        </button>

        <button
          onClick={() => setTab("journal")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
            tab === "journal"
              ? "bg-pgreen text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Double-entry ledger ({journalEntries.length})</span>
        </button>

        <button
          onClick={() => setTab("pnl")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
            tab === "pnl"
              ? "bg-pgreen text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          <Scale className="h-3.5 w-3.5" />
          <span>Income statement (P&L)</span>
        </button>

        <button
          onClick={() => setTab("bank")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
            tab === "bank"
              ? "bg-pgreen text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          <Landmark className="h-3.5 w-3.5" />
          <span>VietQR statement reconciliation ({transactions.length})</span>
        </button>
      </div>

      {/* Main Content Area */}
      {tab === "invoices" ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-4">Invoice number (No.)</th>
                  <th className="py-3 px-4">Customer / Supporter</th>
                  <th className="py-3 px-4">Campaign</th>
                  <th className="py-3 px-4 text-right">Total payment</th>
                  <th className="py-3 px-4 text-center">Method</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Release date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-gray-400">
                      No invoices created yet
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-emerald-50/20 transition">
                      <td className="py-3 px-4 font-mono font-bold text-pgreen">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3 px-4 font-semibold text-gray-900">
                        {inv.backerName}
                      </td>
                      <td className="py-3 px-4 text-gray-600 truncate max-w-xs">
                        {inv.campaignTitle}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-gray-900">
                        {vnd(Number(inv.totalAmount || 0))}
                      </td>
                      <td className="py-3 px-4 text-center text-gray-600">
                        {inv.paymentMethod}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-emerald-700 border border-emerald-200">
                          <CheckCircle className="h-3 w-3" /> {inv.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center text-gray-500">
                        {new Date(inv.issuedAt).toLocaleDateString("vi-VN")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === "journal" ? (
        /* Double-entry Journal View */
        <div className="space-y-4">
          {filteredJournals.map((entry) => (
            <div key={entry.id} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-gray-100 gap-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-pgreen text-sm">{entry.entryNumber}</span>
                  <span className="text-gray-400">•</span>
                  <span className="text-xs font-semibold text-gray-800">{entry.ref}</span>
                </div>
                <div className="text-[0.6875rem] text-gray-400 font-mono">
                  {new Date(entry.date).toLocaleString("vi-VN")}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 text-gray-500 font-semibold border-b border-gray-200">
                    <tr>
                      <th className="py-2 px-3">Account code</th>
                      <th className="py-2 px-3">Account name (VN accounting system)</th>
                      <th className="py-2 px-3">Description</th>
                      <th className="py-2 px-3 text-right">Debit</th>
                      <th className="py-2 px-3 text-right">Credit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {entry.lines.map((l, idx) => (
                      <tr key={idx} className="hover:bg-gray-50/80">
                        <td className="py-2 px-3 font-mono font-bold text-pgreen">{l.accountCode}</td>
                        <td className="py-2 px-3 font-medium text-gray-800">{l.accountName}</td>
                        <td className="py-2 px-3 text-gray-500">{l.label}</td>
                        <td className="py-2 px-3 text-right font-mono font-semibold text-gray-900">
                          {l.debit > 0 ? vnd(l.debit) : "—"}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-semibold text-gray-900">
                          {l.credit > 0 ? vnd(l.credit) : "—"}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-emerald-50/50 font-bold border-t border-gray-200">
                      <td colSpan={3} className="py-2 px-3 text-right text-gray-700">Total (Debit = Credit):</td>
                      <td className="py-2 px-3 text-right font-mono text-pgreen">{vnd(entry.totalDebit)}</td>
                      <td className="py-2 px-3 text-right font-mono text-pgreen">{vnd(entry.totalCredit)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      ) : tab === "pnl" ? (
        /* P&L Financial Report */
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm max-w-3xl space-y-4">
          <div className="pb-3 border-b border-gray-200">
            <h3 className="text-base font-bold text-gray-900">
              Income statement (P&L)
            </h3>
            <p className="text-xs text-gray-500">Summary of revenue, cost of goods, and results</p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="font-semibold text-gray-800">1. Sales and service revenue (Account 511):</span>
              <span className="font-bold text-gray-900">{vnd(totalRevenue)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100 text-rose-600">
              <span className="font-semibold">2. Cost of goods sold (PO purchase cost — Account 632):</span>
              <span className="font-bold">−{vnd(totalPurchaseExpense)}</span>
            </div>
            <div className="flex justify-between py-2.5 border-b-2 border-gray-200 font-bold text-sm bg-gray-50 px-2 rounded-lg">
              <span className="text-gray-900">3. Gross profit (Gross Profit = 1 − 2):</span>
              <span className="text-emerald-700">{vnd(grossProfit)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100 text-amber-700">
              <span className="font-semibold">4. VAT and estimated tax (8%):</span>
              <span className="font-bold">−{vnd(estimatedTax)}</span>
            </div>
            <div className="flex justify-between py-3 border-t-2 border-pgreen font-black text-base bg-emerald-50/60 px-3 rounded-xl">
              <span className="text-pgreen">5. Net income after tax (Net Income):</span>
              <span className="text-pgreen">{vnd(netIncome)}</span>
            </div>
          </div>
        </div>
      ) : (
        /* Bank Reconciliation Table */
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Transaction type</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Transfer description (Content)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-400">
                      No bank balance movement yet
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => {
                    const isIn = tx.transferType === "in" || Number(tx.transferAmount || 0) > 0;
                    return (
                      <tr key={tx.id} className="hover:bg-emerald-50/20 transition">
                        <td className="py-3 px-4 text-gray-500 font-mono">
                          {new Date(tx.createdAt).toLocaleString("vi-VN")}
                        </td>
                        <td className="py-3 px-4">
                          {isIn ? (
                            <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                              <ArrowDownLeft className="h-3.5 w-3.5" /> Money in
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                              <ArrowUpRight className="h-3.5 w-3.5" /> Money out
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-gray-900">
                          {vnd(Number(tx.transferAmount || 0))}
                        </td>
                        <td className="py-3 px-4 font-mono text-gray-700 max-w-md truncate">
                          {tx.content}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
