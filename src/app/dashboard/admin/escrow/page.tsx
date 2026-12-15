"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Wallet,
  ShieldCheck,
  Clock,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Filter,
  FlaskConical,
  CreditCard,
  Building2,
  Check,
  X,
  Send,
} from "lucide-react";
import { formatVND } from "@/lib/utils";
import { toast } from "sonner";
import SimulationToggle from "@/components/admin/SimulationToggle";

interface PayoutItem {
  id: string;
  requestCode: string;
  shopName: string;
  amount: number;
  bankName: string;
  bankAccount: string;
  accountName: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
  isSimulated?: boolean;
}

export default function AdminEscrowPage() {
  const [payouts, setPayouts] = useState<PayoutItem[]>([
    {
      id: "p1",
      requestCode: "POUT-9012",
      shopName: "ABC Fashion Official",
      amount: 25000000,
      bankName: "Vietcombank (VCB)",
      bankAccount: "0071000889922",
      accountName: "NGUYEN QUACH PHU TAI",
      status: "PENDING",
      createdAt: "Today 15:30",
      isSimulated: true,
    },
    {
      id: "p2",
      requestCode: "POUT-8941",
      shopName: "TechZone Vietnam",
      amount: 14500000,
      bankName: "Techcombank (TCB)",
      bankAccount: "19038291823019",
      accountName: "TRAN VAN MINH",
      status: "PENDING",
      createdAt: "Today 11:20",
    },
    {
      id: "p3",
      requestCode: "POUT-8812",
      shopName: "Eco Clean Living",
      amount: 15000000,
      bankName: "Vietcombank (VCB)",
      bankAccount: "0071000889922",
      accountName: "NGUYEN QUACH PHU TAI",
      status: "APPROVED",
      createdAt: "01/11/2026",
      isSimulated: true,
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState<"ALL" | "PENDING" | "APPROVED">("ALL");

  const totalEscrowHolding = 148500000; // Marketplace funds held in escrow for 7 days (account 3388)
  const totalCommissionEarned = 12450000; // Recorded marketplace commission revenue (account 511)
  const totalAvailableToWithdraw = 68200000; // Total available balance shops can withdraw

  // Approve a payout
  const handleApprovePayout = (id: string, requestCode: string) => {
    setPayouts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: "APPROVED" as const } : p))
    );
    toast.success(`Withdrawal ${requestCode} approved. Funds were paid out via Napas 247!`);
  };

  // Reject a withdrawal
  const handleRejectPayout = (id: string, requestCode: string) => {
    setPayouts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: "REJECTED" as const } : p))
    );
    toast.error(`Withdrawal ${requestCode} was rejected. The balance was returned to the shop wallet.`);
  };

  // Export the payout file
  const handleExportBatch = () => {
    toast.success("Exported a Napas 247 batch payout file (VCB-Batch-Payout.csv)");
  };

  // Simulate a marketplace-wide 7-day settlement scan
  const handleSimulateSettlementScan = () => {
    toast.success("🧪 [Simulation] Marketplace scan complete: 14 orders past the 7-day window were paid into seller wallets (platform commission +725,000₫).");
  };

  const filteredPayouts = payouts.filter((p) => {
    if (filterStatus === "ALL") return true;
    return p.status === filterStatus;
  });

  return (
    <div className="min-h-screen bg-slate-50/60 p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-bold text-gray-700 shadow-xs">
            <ShieldCheck size={14} className="text-emerald-600" /> Escrow fund & marketplace reconciliation
          </div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">Escrow ledger & payout orders</h1>
          <p className="text-sm text-gray-500 mt-1">
            Control the 7-day buyer hold, collect the platform commission, and approve payouts to creators.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            type="button"
            onClick={handleExportBatch}
            className="flex-1 md:flex-none px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 hover:bg-gray-50 shadow-xs transition inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <FileSpreadsheet size={16} className="text-emerald-600" />
            <span>Export Napas 247 file</span>
          </button>
          <button
            type="button"
            onClick={handleSimulateSettlementScan}
            className="flex-1 md:flex-none px-4 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 shadow-md transition inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <FlaskConical size={16} />
            <span>🧪 Simulate 7D settlement</span>
          </button>
        </div>
      </div>

      {/* Simulation mode toggle */}
      <div className="rounded-3xl border border-amber-200 bg-white p-6 shadow-xs">
        <div className="text-base font-bold text-gray-900 mb-1">Set up marketplace-wide simulation mode</div>
        <p className="text-xs text-gray-500 mb-4">
          When ON, every withdrawal and escrow payout is approved instantly for testing, with no real bank transfer.
        </p>
        <SimulationToggle />
      </div>

      {/* Three marketplace-wide finance cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-3xl bg-white border border-gray-100 p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">Escrow deposit fund (Acct 3388)</span>
            <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock size={18} />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-black text-amber-700">{formatVND(totalEscrowHolding)}</div>
            <p className="text-xs text-gray-500 mt-1">Buyer VietQR payments held in escrow to protect buyers</p>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-gray-100 p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">Platform commission collected (TK 511)</span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-black text-emerald-700">{formatVND(totalCommissionEarned)}</div>
            <p className="text-xs text-gray-500 mt-1">Settled intermediary marketplace service-fee revenue</p>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-gray-100 p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-800">Total Balance Pending Withdrawal (TK 331)</span>
            <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Wallet size={18} />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-black text-blue-700">{formatVND(totalAvailableToWithdraw)}</div>
            <p className="text-xs text-gray-500 mt-1">Shops can request a bank withdrawal at any time</p>
          </div>
        </div>
      </div>

      {/* Seller withdrawal requests */}
      <div className="rounded-3xl bg-white border border-gray-100 shadow-xs overflow-hidden">
        <div className="border-b border-gray-100 px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-gray-900">Seller Withdrawal Request List</h2>
            <p className="text-xs text-gray-400 mt-0.5">Check account details and approve the payout</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilterStatus("ALL")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                filterStatus === "ALL" ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilterStatus("PENDING")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                filterStatus === "PENDING" ? "bg-amber-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              Pending review
            </button>
            <button
              onClick={() => setFilterStatus("APPROVED")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                filterStatus === "APPROVED" ? "bg-emerald-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              Paid out
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase bg-slate-50/50">
                <th className="py-3.5 px-6">Payout code</th>
                <th className="py-3.5 px-6">Store / Creator</th>
                <th className="py-3.5 px-6">Withdrawal amount</th>
                <th className="py-3.5 px-6">Beneficiary bank</th>
                <th className="py-3.5 px-6">Account Holder</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredPayouts.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 transition">
                  <td className="py-4 px-6 font-mono font-bold text-gray-900">
                    {p.requestCode}
                    {p.isSimulated && (
                      <span className="ml-2 text-[0.625rem] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-sans font-bold">
                        Simulation
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-6 font-bold text-gray-900">{p.shopName}</td>
                  <td className="py-4 px-6 font-black text-emerald-700 text-sm">{formatVND(p.amount)}</td>
                  <td className="py-4 px-6">
                    <div className="font-semibold text-gray-900">{p.bankName}</div>
                    <div className="font-mono text-gray-400">{p.bankAccount}</div>
                  </td>
                  <td className="py-4 px-6 font-semibold uppercase text-gray-800">{p.accountName}</td>
                  <td className="py-4 px-6">
                    {p.status === "PENDING" && (
                      <span className="inline-flex items-center gap-1 text-[0.6875rem] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
                        <Clock size={12} /> Awaiting review
                      </span>
                    )}
                    {p.status === "APPROVED" && (
                      <span className="inline-flex items-center gap-1 text-[0.6875rem] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                        <CheckCircle2 size={12} /> Paid out
                      </span>
                    )}
                    {p.status === "REJECTED" && (
                      <span className="inline-flex items-center gap-1 text-[0.6875rem] font-bold text-red-700 bg-red-50 px-2.5 py-1 rounded-full">
                        <X size={12} /> Rejected
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-6 text-right">
                    {p.status === "PENDING" ? (
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleRejectPayout(p.id, p.requestCode)}
                          className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-bold text-xs transition cursor-pointer"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApprovePayout(p.id, p.requestCode)}
                          className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 font-bold text-xs transition shadow-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Check size={14} /> Approve payout
                        </button>
                      </div>
                    ) : (
                      <span className="text-gray-400 text-xs italic">Processed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

