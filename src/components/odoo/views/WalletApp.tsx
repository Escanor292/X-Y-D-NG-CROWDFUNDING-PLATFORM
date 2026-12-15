"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  CheckCircle2,
  AlertCircle,
  Building2,
  FlaskConical,
  RefreshCw,
  Plus,
} from "lucide-react";
import { formatVND } from "@/lib/utils";
import { toast } from "sonner";
import type { OdooWalletData } from "../types";

interface Props {
  activeSubTab: string;
  setActiveSubTab: (tab: string) => void;
  user?: any;
}

export function WalletApp({ activeSubTab, setActiveSubTab, user }: Props) {
  const [wallet, setWallet] = useState<OdooWalletData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);

  // Withdrawal form
  const [withdrawAmount, setWithdrawAmount] = useState<string>("5000000");
  const [bankCode, setBankCode] = useState<string>("VCB");
  const [bankAccount, setBankAccount] = useState<string>("0071000889922");
  const [accountName, setAccountName] = useState<string>("NGUYEN QUACH PHU TAI");

  const fetchWalletData = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/so/wallet");
      if (!res.ok) throw new Error("Could not load wallet info");
      const json = await res.json();
      setWallet(json.data);
    } catch {
      // Fallback data when the API is not available yet
      setWallet({
        availableBalance: 45200000,
        pendingEscrow: 12850000,
        totalWithdrawn: 120000000,
        totalRevenue: 178050000,
        bankAccountName: "NGUYEN QUACH PHU TAI",
        bankAccountNumber: "0071000889922",
        bankCode: "VCB",
        isSimulation: true,
        transactions: [
          {
            id: "tx-1",
            type: "CREDIT",
            amount: 475000,
            description: "Payout for Marketplace order #SO-9081 (5% platform fee deducted)",
            createdAt: "Today 14:20",
            status: "COMPLETED",
            referenceCode: "SO-9081",
          },
          {
            id: "tx-2",
            type: "ESCROW_HOLD",
            amount: 950000,
            description: "Order #SO-9092 is on the way (Held 7 days for buyer protection)",
            createdAt: "Today 10:15",
            status: "HOLD",
            referenceCode: "SO-9092",
          },
          {
            id: "tx-3",
            type: "PAYOUT",
            amount: -15000000,
            description: "Withdraw to VCB account 0071000889922 (Napas 247 payout order)",
            createdAt: "01/11/2026",
            status: "COMPLETED",
            referenceCode: "POUT-8812",
          },
        ],
        payoutRequests: [
          {
            id: "pr-1",
            requestCode: "POUT-8812",
            amount: 15000000,
            bankName: "Vietcombank (VCB)",
            bankAccount: "0071000889922",
            accountName: "NGUYEN QUACH PHU TAI",
            status: "APPROVED",
            createdAt: "01/11/2026 09:30",
            isSimulated: true,
          },
        ],
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWalletData();
  }, []);

  // Simulate an escrow deposit
  const handleSimulateAddEscrow = async () => {
    setIsBusy(true);
    try {
      const res = await fetch("/api/so/wallet/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ADD_ESCROW", amount: 1500000 }),
      });
      const data = await res.json();
      toast.success(data.message || "🧪 Simulation succeeded: +1,500,000 ₫ added to escrow");
      fetchWalletData();
    } catch {
      toast.error("Could not start the simulation");
    } finally {
      setIsBusy(false);
    }
  };

  // Simulate an instant payout
  const handleSimulateReleaseEscrow = async () => {
    setIsBusy(true);
    try {
      const res = await fetch("/api/so/wallet/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "RELEASE_ESCROW" }),
      });
      const data = await res.json();
      toast.success(data.message || "🧪 7-day payout simulation succeeded!");
      fetchWalletData();
    } catch {
      toast.error("Could not start the simulation");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Simulation Banner */}
      <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-700">
            <FlaskConical size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-200/80 px-2.5 py-0.5 rounded-full">
                🧪 Simulation mode is on
              </span>
              <span className="text-xs text-amber-900 font-semibold">Test account</span>
            </div>
            <p className="text-xs text-amber-950 mt-0.5">
              You can simulate payment flows, skip the 7-day wait, and try a payout without a real transfer.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            type="button"
            onClick={handleSimulateAddEscrow}
            disabled={isBusy}
            className="flex-1 md:flex-none px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 transition shadow-sm inline-flex items-center justify-center gap-1.5"
          >
            <Plus size={14} />
            +1.5M Escrow
          </button>
          <button
            type="button"
            onClick={handleSimulateReleaseEscrow}
            disabled={isBusy}
            className="flex-1 md:flex-none px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition shadow-sm inline-flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 size={14} />
            Release the 7-day hold
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
        <strong>Read-only.</strong> Withdrawals no longer start here: the creator wallet handles the bank transfer,
        the admin review and the fee, so both pages always agree. Use “Withdraw in the new wallet”.
      </div>

      {/* Three balance cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Available balance */}
        <div className="rounded-2xl bg-white border border-emerald-100 p-6 shadow-sm relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">Available balance</span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Wallet size={18} />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-black text-emerald-700">
              {wallet ? formatVND(wallet.availableBalance) : "..."}
            </div>
            <p className="text-xs text-gray-500 mt-1">Available to withdraw to your bank now</p>
          </div>
          <Link
            href="/dashboard/creator/payout"
            className="mt-5 w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition shadow-sm flex items-center justify-center gap-1.5"
          >
            <ArrowUpRight size={14} />
            Withdraw in the new wallet
          </Link>
        </div>

        {/* 7-day escrow hold */}
        <div className="rounded-2xl bg-white border border-amber-100 p-6 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">Escrow hold (7 days)</span>
            <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock size={18} />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-black text-amber-700">
              {wallet ? formatVND(wallet.pendingEscrow) : "..."}
            </div>
            <p className="text-xs text-gray-500 mt-1">Held until the buyer confirms delivery</p>
          </div>
          <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span>Auto-disburse after 7 days</span>
            <span className="font-bold text-amber-600">3 orders waiting</span>
          </div>
        </div>

        {/* Total revenue received */}
        <div className="rounded-2xl bg-white border border-blue-100 p-6 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-800">Cumulative revenue</span>
            <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-black text-blue-700">
              {wallet ? formatVND(wallet.totalRevenue) : "..."}
            </div>
            <p className="text-xs text-gray-500 mt-1">Successfully withdrawn: {wallet ? formatVND(wallet.totalWithdrawn) : "0 ₫"}</p>
          </div>
          <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span>Linked account:</span>
            <span className="font-bold text-gray-800">VCB •••• 8922</span>
          </div>
        </div>
      </div>

      {/* Tabs: wallet history vs withdrawal requests */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setActiveSubTab("overview")}
              className={`text-sm font-bold pb-1 cursor-pointer transition ${
                activeSubTab === "overview" || !activeSubTab
                  ? "text-emerald-700 border-b-2 border-emerald-600"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              Balance history (ledger)
            </button>
            <button
              onClick={() => setActiveSubTab("payouts")}
              className={`text-sm font-bold pb-1 cursor-pointer transition ${
                activeSubTab === "payouts"
                  ? "text-emerald-700 border-b-2 border-emerald-600"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              Withdrawal requests ({wallet?.payoutRequests?.length || 0})
            </button>
          </div>

          <button
            onClick={fetchWalletData}
            disabled={isLoading}
            className="p-2 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-50 transition"
            title="Refresh data"
          >
            <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
          </button>
        </div>

        {/* Table contents */}
        <div className="p-6">
          {activeSubTab === "payouts" ? (
            /* Withdrawal requests */
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase">
                    <th className="py-3 px-4">Payout code</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Beneficiary bank</th>
                    <th className="py-3 px-4">Account Holder</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {wallet?.payoutRequests.map((pr) => (
                    <tr key={pr.id} className="hover:bg-slate-50 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-gray-900">
                        {pr.requestCode}
                        {pr.isSimulated && (
                          <span className="ml-2 text-[0.625rem] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-sans font-bold">
                            Simulation
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-emerald-700 text-sm">
                        {formatVND(pr.amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-gray-900">{pr.bankName}</div>
                        <div className="text-gray-400 font-mono">{pr.bankAccount}</div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-gray-800">{pr.accountName}</td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 text-[0.6875rem] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          <CheckCircle2 size={12} />
                          Paid out
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-gray-500">{pr.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            /* Ledger history */
            <div className="space-y-3">
              {wallet?.transactions.map((tx) => {
                const isPositive = tx.amount > 0;
                return (
                  <div
                    key={tx.id}
                    className="p-4 rounded-xl border border-gray-100 hover:border-gray-200 transition flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                          tx.type === "PAYOUT"
                            ? "bg-red-50 text-red-600"
                            : tx.type === "ESCROW_HOLD"
                            ? "bg-amber-50 text-amber-600"
                            : "bg-emerald-50 text-emerald-600"
                        }`}
                      >
                        {tx.type === "PAYOUT" ? (
                          <ArrowUpRight size={18} />
                        ) : tx.type === "ESCROW_HOLD" ? (
                          <Clock size={18} />
                        ) : (
                          <ArrowDownLeft size={18} />
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-gray-900">{tx.description}</div>
                        <div className="text-xs text-gray-400 mt-0.5 flex items-center gap-2">
                          <span>{tx.createdAt}</span>
                          {tx.referenceCode && (
                            <>
                              <span>•</span>
                              <span className="font-mono text-gray-500">Ref: {tx.referenceCode}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div
                      className={`text-base font-black ${
                        isPositive ? "text-emerald-600" : "text-gray-900"
                      }`}
                    >
                      {isPositive ? `+${formatVND(tx.amount)}` : formatVND(tx.amount)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}

