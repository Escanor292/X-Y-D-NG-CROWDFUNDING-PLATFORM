"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Store,
  Building2,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Search,
  ExternalLink,
  ShoppingBag,
  RefreshCw,
} from "lucide-react";
import { formatVND } from "@/lib/utils";
import { toast } from "sonner";
import AdminLockButton from "@/components/admin/AdminLockButton";
import { useBrandName } from "@/i18n";

type Partner = {
  id: string;
  name: string;
  email: string;
  status: string;
  joinedAt: string;
  kycId: string | null;
  kycStatus: string;
  campaignCount: number;
  activeCampaignCount: number;
  revenue: number;
  storefrontHref: string | null;
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("vi-VN");
}

export default function AdminTenantsPage() {
  const brandName = useBrandName();
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterKyc, setFilterKyc] = useState<string>("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/tenants", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not load partners");
      setPartners(Array.isArray(data.shops) ? data.shops : []);
    } catch (err: any) {
      setError(err.message || "Could not load partners");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const approveKyc = async (partner: Partner) => {
    if (!partner.kycId) {
      toast.error("This partner has not submitted a KYC profile yet");
      return;
    }
    setBusyId(partner.id);
    try {
      const res = await fetch(`/api/admin/kyc/${partner.kycId}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "APPROVE" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not approve the profile");
      setPartners((current) =>
        current.map((item) => (item.id === partner.id ? { ...item, kycStatus: "VERIFIED" } : item))
      );
      toast.success(`Approved KYC for ${partner.name}`);
    } catch (err: any) {
      toast.error(err.message || "Could not approve the profile");
    } finally {
      setBusyId(null);
    }
  };

  const stats = useMemo(() => {
    const revenue = partners.reduce((total, partner) => total + partner.revenue, 0);
    return {
      total: partners.length,
      kycApproved: partners.filter((partner) => partner.kycStatus === "VERIFIED").length,
      activeStores: partners.filter((partner) => partner.status !== "BANNED").length,
      revenue,
    };
  }, [partners]);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return partners.filter((partner) => {
      const matchesKeyword =
        !keyword ||
        partner.name.toLowerCase().includes(keyword) ||
        partner.email.toLowerCase().includes(keyword);
      const matchesKyc = filterKyc === "ALL" || partner.kycStatus === filterKyc;
      return matchesKeyword && matchesKyc;
    });
  }, [partners, search, filterKyc]);

  return (
    <div className="space-y-8 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-black uppercase tracking-wider text-pgreen bg-emerald-100/80 px-2.5 py-0.5 rounded-full">
              Multi-vendor storefronts
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-display">
            Creators &amp; Partner Stores
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Every creator selling on {brandName}, with live campaign, revenue and KYC data from SQL Server.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:border-pgreen hover:text-pgreen disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Total partners</span>
            <Store className="w-5 h-5 text-pgreen" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2 font-display">
            {loading ? "—" : stats.total}
          </div>
          <div className="text-xs text-slate-400 font-semibold mt-1">Creator accounts</div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>KYC approved</span>
            <ShieldCheck className="w-5 h-5 text-blue-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2 font-display">
            {loading ? "—" : stats.kycApproved}
          </div>
          <div className="text-xs text-slate-400 font-semibold mt-1">Escrow-backed trust</div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Active stores</span>
            <Building2 className="w-5 h-5 text-purple-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2 font-display">
            {loading ? "—" : stats.activeStores}
          </div>
          <div className="text-xs text-purple-600 font-semibold mt-1">Not suspended</div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Reconciled revenue</span>
            <ShoppingBag className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-pgreen mt-2 font-display">
            {loading ? "—" : formatVND(stats.revenue)}
          </div>
          <div className="text-xs text-slate-400 font-semibold mt-1">Successfully collected pledges</div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search stores or owners..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-pgreen"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={filterKyc}
              onChange={(event) => setFilterKyc(event.target.value)}
              className="px-4 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:border-pgreen bg-white"
            >
              <option value="ALL">All KYC statuses</option>
              <option value="VERIFIED">Verified</option>
              <option value="PENDING">Pending review</option>
              <option value="REJECTED">Rejected</option>
              <option value="NOT_SUBMITTED">Not submitted</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="px-5 py-4 text-xs font-semibold text-red-700 bg-red-50 border-b border-red-100">
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-5">Store</th>
                <th className="py-3.5 px-5">Owner</th>
                <th className="py-3.5 px-5">Campaigns</th>
                <th className="py-3.5 px-5">Reconciled revenue</th>
                <th className="py-3.5 px-5">Official KYC</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((partner) => (
                <tr key={partner.id} className="hover:bg-slate-50/50 transition">
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-pgreen shrink-0 font-bold">
                        <Store size={18} />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{partner.name}</div>
                        <div className="text-[0.6875rem] text-slate-400 font-mono mt-0.5">
                          Joined {formatDate(partner.joinedAt)}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-4 px-5">
                    <div className="font-semibold text-slate-800 break-all">{partner.email}</div>
                  </td>

                  <td className="py-4 px-5">
                    <span className="font-bold text-slate-700">{partner.campaignCount} campaigns</span>
                    <span className="block text-[0.6875rem] text-slate-400">{partner.activeCampaignCount} active</span>
                  </td>

                  <td className="py-4 px-5">
                    <span className="font-bold text-pgreen text-sm">{formatVND(partner.revenue)}</span>
                  </td>

                  <td className="py-4 px-5">
                    {partner.kycStatus === "VERIFIED" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.6875rem] font-bold bg-emerald-100/70 text-emerald-800">
                        <CheckCircle2 size={12} /> KYC done
                      </span>
                    ) : partner.kycStatus === "PENDING" ? (
                      <button
                        type="button"
                        onClick={() => void approveKyc(partner)}
                        disabled={busyId === partner.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.6875rem] font-bold bg-amber-100 text-amber-800 hover:bg-amber-200 transition disabled:opacity-50"
                      >
                        <AlertCircle size={12} /> {busyId === partner.id ? "Approving..." : "Approve KYC"}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.6875rem] font-bold bg-slate-100 text-slate-600">
                        {partner.kycStatus === "REJECTED" ? "Rejected" : "Not submitted"}
                      </span>
                    )}
                  </td>

                  <td className="py-4 px-5">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[0.6875rem] font-bold ${
                        partner.status === "BANNED" ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-800"
                      }`}
                    >
                      {partner.status === "BANNED" ? "Suspended" : "Active"}
                    </span>
                  </td>

                  <td className="py-4 px-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {partner.storefrontHref && (
                        <Link
                          href={partner.storefrontHref}
                          target="_blank"
                          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-pgreen hover:bg-slate-50 transition"
                          title="View storefront"
                        >
                          <ExternalLink size={14} />
                        </Link>
                      )}
                      <AdminLockButton
                        type="user"
                        id={partner.id}
                        locked={partner.status === "BANNED"}
                        onSuccess={() => void load()}
                      />
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 px-5 text-center text-xs font-semibold text-slate-400">
                    {error ? "Partner list is unavailable." : "No partners match this filter yet."}
                  </td>
                </tr>
              )}

              {loading && (
                <tr>
                  <td colSpan={7} className="py-10 px-5 text-center text-xs font-semibold text-slate-400">
                    Loading partners from SQL Server...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
