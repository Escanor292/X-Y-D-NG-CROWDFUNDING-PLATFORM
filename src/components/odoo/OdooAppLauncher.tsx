"use client";

import {
  ShoppingBag,
  Store,
  ShoppingCart,
  Package,
  Receipt,
  Users,
  Settings,
  Wallet,
  Globe,
  X,
} from "lucide-react";
import type { OdooAppId, OdooStats } from "./types";
import { useBrandName } from "@/i18n";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  activeApp: OdooAppId;
  onSelectApp: (app: OdooAppId) => void;
  stats?: OdooStats | null;
}

interface AppTile {
  id: OdooAppId;
  name: string;
  category: string;
  color: string;
  icon: any;
  badge?: string | number;
  description: string;
}

export function OdooAppLauncher({
  isOpen,
  onClose,
  activeApp,
  onSelectApp,
  stats,
}: Props) {
  const brandName = useBrandName();
  if (!isOpen) return null;

  const APPS: AppTile[] = [
    {
      id: "sales",
      name: "Sales",
      category: "Business & Orders",
      color: "bg-pgreen",
      icon: ShoppingBag,
      badge: stats?.pendingOrdersCount ? `${stats.pendingOrdersCount} pending` : undefined,
      description: "Orders, support pledges, shipping Kanban, and internal notes",
    },
    {
      id: "pos",
      name: "Point of sale (POS)",
      category: "Direct sales",
      color: "bg-emerald-600",
      icon: Store,
      badge: "Open shift",
      description: "Counter checkout, code scan, calculate change, dynamic VietQR, and shift closeout",
    },
    {
      id: "purchase",
      name: "Purchasing & suppliers",
      category: "Supply & Materials",
      color: "bg-teal-700",
      icon: ShoppingCart,
      badge: "New",
      description: "Manage suppliers, create purchase orders (POs), and auto-approve stock receipts",
    },
    {
      id: "inventory",
      name: "Inventory",
      category: "Manage inventory",
      color: "bg-amber-600",
      icon: Package,
      badge: stats?.lowStockCount ? `${stats.lowStockCount} low stock` : undefined,
      description: "Product catalog, out-of-stock alerts, stock in/out slips, and lot management",
    },
    {
      id: "invoicing",
      name: "Accounting & Invoices",
      category: "Finance & Tax",
      color: "bg-blue-700",
      icon: Receipt,
      badge: "Double-entry ledger",
      description: "VAT invoices, VietQR statement reconciliation, double-entry ledger, and P&L reports",
    },
    {
      id: "crm",
      name: "Customers & CRM",
      category: "Partnerships",
      color: "bg-indigo-600",
      icon: Users,
      badge: stats?.activeOpportunitiesCount ? `${stats.activeOpportunitiesCount} opportunities` : undefined,
      description: "Backers & Creators directory, staged funding-opportunity funnel",
    },
    {
      id: "wallet",
      name: "Wallet & reconciliation",
      category: "Finance & Disbursement",
      color: "bg-emerald-700",
      icon: Wallet,
      badge: "Escrow 7D",
      description: "Available balance, 7-day escrow hold, and bank withdrawal requests",
    },
    {
      id: "channels",
      name: "Multi-channel Sales",
      category: "Omnichannel integration",
      color: "bg-violet-600",
      icon: Globe,
      badge: "Shopee/Web",
      description: "Sync Shopee and TikTok Shop orders and stock, and manage your own website Storefront",
    },
    {
      id: "settings",
      name: "Setup",
      category: "System",
      color: "bg-slate-700",
      icon: Settings,
      description: "Company/household business profile, VietQR payout account, tax rate",
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 transition-all animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-2xl bg-white p-6 md:p-8 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-6 border-b border-gray-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-pgreen"></span>
              <h2 className="text-xl font-bold text-gray-900 tracking-tight">Odoo Apps Launcher</h2>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Business and retail app suite for {brandName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Grid of Apps */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 pt-6">
          {APPS.map((app) => {
            const Icon = app.icon;
            const isSelected = activeApp === app.id;

            return (
              <button
                key={app.id}
                onClick={() => {
                  onSelectApp(app.id);
                  onClose();
                }}
                className={`group relative flex flex-col items-start p-4 rounded-xl border text-left transition-all ${
                  isSelected
                    ? "border-pgreen bg-emerald-50/50 shadow-sm ring-2 ring-pgreen/20"
                    : "border-gray-200 hover:border-gray-300 hover:bg-gray-50/80 hover:shadow-md"
                }`}
              >
                <div className="flex w-full items-start justify-between mb-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-sm transition-transform group-hover:scale-105 ${app.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  {app.badge && (
                    <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[0.625rem] font-semibold text-emerald-800">
                      {app.badge}
                    </span>
                  )}
                </div>

                <div className="text-sm font-bold text-gray-900 group-hover:text-pgreen transition-colors">
                  {app.name}
                </div>
                <div className="text-[0.6875rem] font-medium text-gray-400 mt-0.5">
                  {app.category}
                </div>
                <p className="text-xs text-gray-500 mt-2 line-clamp-2">
                  {app.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-8 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
          <span className="text-pgreen font-semibold">{brandName} Enterprise ERP Suite</span>
          <span>Press ESC to close the app launcher</span>
        </div>
      </div>
    </div>
  );
}
