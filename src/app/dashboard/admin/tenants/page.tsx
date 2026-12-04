"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Store,
  Building2,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Search,
  Filter,
  ExternalLink,
  Globe,
  Tag,
  Lock,
  Unlock,
  Sparkles,
  ShoppingBag,
} from "lucide-react";
import { formatVND } from "@/lib/utils";
import { toast } from "sonner";
import SimulationToggle from "@/components/admin/SimulationToggle";

interface TenantShop {
  id: string;
  name: string;
  slug: string;
  ownerName: string;
  ownerEmail: string;
  subdomain: string;
  customDomain: string | null;
  productCount: number;
  totalRevenue: number;
  kycStatus: "VERIFIED" | "PENDING" | "REJECTED";
  status: "ACTIVE" | "SUSPENDED";
  commissionRate: number; // platform fee %
  joinedAt: string;
}

export default function AdminTenantsPage() {
  const [search, setSearch] = useState("");
  const [filterKyc, setFilterKyc] = useState<string>("ALL");

  const [shops, setShops] = useState<TenantShop[]>([
    {
      id: "shop-1",
      name: "ABC Fashion Official",
      slug: "abc-fashion",
      ownerName: "Nguyễn Quách Phú Tài",
      ownerEmail: "phutaigameplay@gmail.com",
      subdomain: "abcfashion.platform.vn",
      customDomain: "abcfashion.vn",
      productCount: 24,
      totalRevenue: 125000000,
      kycStatus: "VERIFIED",
      status: "ACTIVE",
      commissionRate: 5,
      joinedAt: "15/10/2026",
    },
    {
      id: "shop-2",
      name: "TechZone Vietnam",
      slug: "techzone",
      ownerName: "Trần Minh Đức",
      ownerEmail: "duc.techzone@gmail.com",
      subdomain: "techzone.platform.vn",
      customDomain: null,
      productCount: 18,
      totalRevenue: 84000000,
      kycStatus: "VERIFIED",
      status: "ACTIVE",
      commissionRate: 5,
      joinedAt: "20/10/2026",
    },
    {
      id: "shop-3",
      name: "Artisan Ceramic Crafts",
      slug: "gom-moc",
      ownerName: "Lê Hoàng Yến",
      ownerEmail: "yengom@artcraft.vn",
      subdomain: "gommoc.platform.vn",
      customDomain: "gommoc.art",
      productCount: 12,
      totalRevenue: 32000000,
      kycStatus: "PENDING",
      status: "ACTIVE",
      commissionRate: 8,
      joinedAt: "01/11/2026",
    },
    {
      id: "shop-4",
      name: "Highland Clean Produce",
      slug: "nong-san-cao-nguyen",
      ownerName: "Phạm Văn Sơn",
      ownerEmail: "sonfarm@dalat.vn",
      subdomain: "farmdalat.platform.vn",
      customDomain: null,
      productCount: 9,
      totalRevenue: 15400000,
      kycStatus: "VERIFIED",
      status: "ACTIVE",
      commissionRate: 5,
      joinedAt: "28/10/2026",
    },
  ]);

  const toggleStatus = (id: string) => {
    setShops((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const nextStatus = s.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
        toast.success(
          nextStatus === "ACTIVE"
            ? `Reactivated the shop "${s.name}"`
            : `Suspended the shop "${s.name}"`
        );
        return { ...s, status: nextStatus };
      })
    );
  };

  const verifyKyc = (id: string) => {
    setShops((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        toast.success(`Approved Official KYC for the shop "${s.name}"`);
        return { ...s, kycStatus: "VERIFIED" };
      })
    );
  };

  const filteredShops = shops.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.ownerName.toLowerCase().includes(search.toLowerCase()) ||
      s.subdomain.toLowerCase().includes(search.toLowerCase());
    const matchesKyc = filterKyc === "ALL" || s.kycStatus === filterKyc;
    return matchesSearch && matchesKyc;
  });

  return (
    <div className="space-y-8 p-4 sm:p-6 lg:p-8">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-black uppercase tracking-wider text-pgreen bg-emerald-100/80 px-2.5 py-0.5 rounded-full">
              Omnichannel Multi-Tenant
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-display">
            Shop & Partner Management (Tenants)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review KYC, assign subdomain or custom domains, and set the platform commission rate.
          </p>
        </div>

        <div className="shrink-0">
          <SimulationToggle />
        </div>
      </div>

      {/* 2. Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Total Shops</span>
            <Store className="w-5 h-5 text-pgreen" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2 font-display">
            {shops.length}
          </div>
          <div className="text-xs text-emerald-600 font-semibold mt-1">100% Active</div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>KYC approved</span>
            <ShieldCheck className="w-5 h-5 text-blue-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2 font-display">
            {shops.filter((s) => s.kycStatus === "VERIFIED").length}
          </div>
          <div className="text-xs text-slate-400 font-semibold mt-1">Escrow-backed trust</div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Custom Domain (CNAME)</span>
            <Globe className="w-5 h-5 text-purple-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2 font-display">
            {shops.filter((s) => s.customDomain).length}
          </div>
          <div className="text-xs text-purple-600 font-semibold mt-1">SSL certificate issued</div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase">
            <span>Total Platform Revenue</span>
            <ShoppingBag className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-pgreen mt-2 font-display">
            {formatVND(shops.reduce((s, i) => s + i.totalRevenue, 0))}
          </div>
          <div className="text-xs text-slate-400 font-semibold mt-1">Total transaction value (GMV)</div>
        </div>
      </div>

      {/* 3. Filters and list */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search shops, owners, domains..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-pgreen"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={filterKyc}
              onChange={(e) => setFilterKyc(e.target.value)}
              className="px-4 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:border-pgreen bg-white"
            >
              <option value="ALL">All KYC statuses</option>
              <option value="VERIFIED">Verified (Official)</option>
              <option value="PENDING">Profile pending review</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-5">Store & domain</th>
                <th className="py-3.5 px-5">Owner</th>
                <th className="py-3.5 px-5">Products</th>
                <th className="py-3.5 px-5">Cumulative revenue</th>
                <th className="py-3.5 px-5">Official KYC</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredShops.map((shop) => (
                <tr key={shop.id} className="hover:bg-slate-50/50 transition">
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-pgreen shrink-0 font-bold">
                        <Store size={18} />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{shop.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                          <span>{shop.subdomain}</span>
                          {shop.customDomain && (
                            <span className="text-purple-600 font-bold bg-purple-50 px-1.5 py-0.2 rounded border border-purple-200">
                              {shop.customDomain}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-4 px-5">
                    <div className="font-semibold text-slate-800">{shop.ownerName}</div>
                    <div className="text-[11px] text-slate-400">{shop.ownerEmail}</div>
                  </td>

                  <td className="py-4 px-5">
                    <span className="font-bold text-slate-700">{shop.productCount} items</span>
                    <span className="block text-[11px] text-slate-400">Platform fee: {shop.commissionRate}%</span>
                  </td>

                  <td className="py-4 px-5">
                    <span className="font-bold text-pgreen text-sm">
                      {formatVND(shop.totalRevenue)}
                    </span>
                  </td>

                  <td className="py-4 px-5">
                    {shop.kycStatus === "VERIFIED" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100/70 text-emerald-800">
                        <CheckCircle2 size={12} /> KYC done
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => verifyKyc(shop.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 hover:bg-amber-200 transition"
                      >
                        <AlertCircle size={12} /> Approve KYC
                      </button>
                    )}
                  </td>

                  <td className="py-4 px-5">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        shop.status === "ACTIVE"
                          ? "bg-slate-100 text-slate-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {shop.status === "ACTIVE" ? "Activity" : "Suspended"}
                    </span>
                  </td>

                  <td className="py-4 px-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/storefront/${shop.slug}`}
                        target="_blank"
                        className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-pgreen hover:bg-slate-50 transition"
                        title="View storefront"
                      >
                        <ExternalLink size={14} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleStatus(shop.id)}
                        className={`p-2 rounded-xl border transition ${
                          shop.status === "ACTIVE"
                            ? "border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50"
                            : "border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                        }`}
                        title={shop.status === "ACTIVE" ? "Suspend shop" : "Unlock shop"}
                      >
                        {shop.status === "ACTIVE" ? <Lock size={14} /> : <Unlock size={14} />}
                      </button>
                    </div>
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

