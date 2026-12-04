"use client";

import Link from "next/link";
import { LayoutGrid, Search, ArrowLeft, RefreshCw } from "lucide-react";
import type { OdooAppId } from "./types";

interface Props {
  activeApp: OdooAppId;
  setActiveApp: (app: OdooAppId) => void;
  launcherOpen: boolean;
  setLauncherOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  activeSubTab: string;
  setActiveSubTab: (tab: string) => void;
  onRefresh: () => void;
  isLoading: boolean;
  user?: any;
}

const APP_TITLES: Record<OdooAppId, { label: string; iconText: string; tabs: { id: string; label: string }[] }> = {
  sales: {
    label: "Sales",
    iconText: "🛍️",
    tabs: [
      { id: "orders", label: "Order" },
      { id: "kanban", label: "Processing workflow" },
    ],
  },
  pos: {
    label: "Point of sale (POS)",
    iconText: "🏪",
    tabs: [
      { id: "cashier", label: "Cashier screen" },
      { id: "session", label: "Shift session" },
    ],
  },
  purchase: {
    label: "Purchasing & suppliers",
    iconText: "🛒",
    tabs: [
      { id: "orders", label: "Purchase order (PO)" },
      { id: "vendors", label: "Supplier" },
    ],
  },
  inventory: {
    label: "Inventory",
    iconText: "📦",
    tabs: [
      { id: "products", label: "Products & inventory" },
      { id: "moves", label: "Receipt / issue slips" },
      { id: "locations", label: "Locations & lots" },
    ],
  },
  invoicing: {
    label: "Accounting & Invoices",
    iconText: "🧾",
    tabs: [
      { id: "invoices", label: "Invoice" },
      { id: "journal", label: "Double-entry general ledger" },
      { id: "pnl", label: "P&L report" },
      { id: "bank", label: "VietQR reconciliation" },
    ],
  },
  crm: {
    label: "Customers & CRM",
    iconText: "👥",
    tabs: [
      { id: "pipeline", label: "Opportunity pipeline" },
      { id: "contacts", label: "Contacts" },
    ],
  },
  wallet: {
    label: "Wallet & reconciliation",
    iconText: "💰",
    tabs: [
      { id: "overview", label: "Wallet overview" },
      { id: "payouts", label: "Withdrawal requests" },
      { id: "ledger", label: "Change history" },
    ],
  },
  channels: {
    label: "Multi-channel Sales",
    iconText: "🌐",
    tabs: [
      { id: "marketplace", label: "Tu Te marketplace" },
      { id: "shopee", label: "Shopee Open Sync" },
      { id: "storefront", label: "Own storefront" },
    ],
  },
  settings: {
    label: "Setup",
    iconText: "⚙️",
    tabs: [
      { id: "company", label: "Company profile & VietQR" },
    ],
  },
};

export function OdooNavbar({
  activeApp,
  setActiveApp,
  launcherOpen,
  setLauncherOpen,
  searchQuery,
  setSearchQuery,
  activeSubTab,
  setActiveSubTab,
  onRefresh,
  isLoading,
  user,
}: Props) {
  const currentAppConfig = APP_TITLES[activeApp];

  return (
    <header className="sticky top-0 z-40 bg-pgreen text-white shadow-md select-none">
      <div className="flex h-12 items-center justify-between px-3 md:px-4">
        {/* Left: App Switcher & App Title */}
        <div className="flex items-center gap-2 md:gap-3">
          <button
            onClick={() => setLauncherOpen((prev) => !prev)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              launcherOpen
                ? "bg-white/30 text-white"
                : "bg-white/15 hover:bg-white/25 text-white"
            }`}
            title="Open the Odoo app grid (App Switcher)"
          >
            <LayoutGrid className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2">
            <span className="text-sm md:text-base font-bold tracking-tight text-white flex items-center gap-1.5">
              <span>{currentAppConfig.iconText}</span>
              <span className="hidden sm:inline">{currentAppConfig.label}</span>
            </span>
          </div>

          {/* Sub Navigation Tabs */}
          <nav className="ml-2 hidden lg:flex items-center gap-1">
            {currentAppConfig.tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  activeSubTab === tab.id
                    ? "bg-black/20 text-white font-semibold shadow-inner"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Center: Search Bar */}
        <div className="mx-2 max-w-xs md:max-w-sm flex-1">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/70" />
            <input
              type="text"
              placeholder={`Search in ${currentAppConfig.label}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-7 w-full rounded bg-white/15 pl-8 pr-3 text-xs text-white placeholder-white/70 outline-none transition focus:bg-white/25 focus:ring-1 focus:ring-white/40"
            />
          </div>
        </div>

        {/* Right: Actions & User */}
        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="flex h-7 items-center gap-1.5 rounded bg-white/15 hover:bg-white/25 px-2 text-xs font-medium transition disabled:opacity-50"
            title="Real-time data sync"
          >
            <RefreshCw className={`h-3 w-3 ${isLoading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <Link
            href="/dashboard/admin"
            className="flex h-7 items-center gap-1.5 rounded bg-black/20 hover:bg-black/30 px-2.5 text-xs font-medium text-white transition hover:text-white"
          >
            <ArrowLeft className="h-3 w-3" />
            <span className="hidden sm:inline">Back to Admin</span>
          </Link>

          {user && (
            <div className="flex items-center gap-1.5 pl-1 text-xs text-white font-medium">
              <span className="h-2 w-2 rounded-full bg-emerald-300 ring-2 ring-emerald-300/30"></span>
              <span className="hidden md:inline truncate max-w-[100px]">{user.name || "Admin"}</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
