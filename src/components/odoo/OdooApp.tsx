"use client";

import { useEffect, useState, useCallback } from "react";
import { OdooNavbar } from "./OdooNavbar";
import { OdooAppLauncher } from "./OdooAppLauncher";
import { SalesApp } from "./views/SalesApp";
import { PosApp } from "./views/PosApp";
import { PurchaseApp } from "./views/PurchaseApp";
import { InventoryApp } from "./views/InventoryApp";
import { InvoicingApp } from "./views/InvoicingApp";
import { CrmApp } from "./views/CrmApp";
import { WalletApp } from "./views/WalletApp";
import { ChannelsApp } from "./views/ChannelsApp";
import { SettingsApp } from "./views/SettingsApp";
import type {
  OdooAppId,
  OdooOrder,
  OdooProduct,
  OdooCustomer,
  OdooInvoice,
  OdooTransaction,
  OdooPurchaseOrder,
  OdooVendor,
  OdooStockMove,
  OdooJournalEntry,
  OdooOpportunity,
  OdooPosSession,
  OdooStats,
} from "./types";

interface Props {
  user?: any;
}

export function OdooApp({ user }: Props) {
  const [activeApp, setActiveApp] = useState<OdooAppId>("sales");
  const [activeSubTab, setActiveSubTab] = useState<string>("orders");
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Data states
  const [orders, setOrders] = useState<OdooOrder[]>([]);
  const [products, setProducts] = useState<OdooProduct[]>([]);
  const [customers, setCustomers] = useState<OdooCustomer[]>([]);
  const [invoices, setInvoices] = useState<OdooInvoice[]>([]);
  const [transactions, setTransactions] = useState<OdooTransaction[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<OdooPurchaseOrder[]>([]);
  const [vendors, setVendors] = useState<OdooVendor[]>([]);
  const [stockMoves, setStockMoves] = useState<OdooStockMove[]>([]);
  const [journalEntries, setJournalEntries] = useState<OdooJournalEntry[]>([]);
  const [opportunities, setOpportunities] = useState<OdooOpportunity[]>([]);
  const [posSession, setPosSession] = useState<OdooPosSession | null>(null);
  const [stats, setStats] = useState<OdooStats | null>(null);

  // Fetch real data from Odoo API
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/odoo");
      if (!res.ok) throw new Error("Could not load data from the server");
      const json = await res.json();
      if (json.ok && json.data) {
        setOrders(json.data.orders || []);
        setProducts(json.data.products || []);
        setCustomers(json.data.customers || []);
        setInvoices(json.data.invoices || []);
        setTransactions(json.data.transactions || []);
        setPurchaseOrders(json.data.purchaseOrders || []);
        setVendors(json.data.vendors || []);
        setStockMoves(json.data.stockMoves || []);
        setJournalEntries(json.data.journalEntries || []);
        setOpportunities(json.data.opportunities || []);
        setPosSession(json.data.posSession || null);
        setStats(json.data.stats || null);
      }
    } catch (err: any) {
      console.error("[Odoo fetch error]", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Read URL query param ?app= (e.g. /so?app=channels)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const app = params.get("app") as OdooAppId | null;
      if (app && ["sales", "pos", "purchase", "inventory", "invoicing", "crm", "wallet", "channels", "settings"].includes(app)) {
        setActiveApp(app);
      }
    }
  }, []);

  // Keyboard shortcut: ESC to toggle App Launcher
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLauncherOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Action handlers
  const handleUpdateFulfillment = async (pledgeId: string, status: string) => {
    const res = await fetch("/api/odoo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_FULFILLMENT", pledgeId, status }),
    });
    if (!res.ok) throw new Error("Failed to update shipping");
    setOrders((prev) =>
      prev.map((o) => (o.id === pledgeId ? { ...o, fulfillmentStatus: status } : o))
    );
  };

  const handlePosCheckout = async (data: {
    items: { rewardId?: string; name: string; price: number; qty: number }[];
    paymentMethod: "cash" | "qr";
    customerName: string;
    totalAmount: number;
  }) => {
    const res = await fetch("/api/odoo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CREATE_POS_ORDER", ...data }),
    });
    if (!res.ok) throw new Error("Failed to create POS order");
    const json = await res.json();
    await fetchData();
    return json;
  };

  const handleUpdateStock = async (rewardId: string, newStock: number) => {
    const res = await fetch("/api/odoo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_STOCK", rewardId, newStock }),
    });
    if (!res.ok) throw new Error("Failed to update stock");
    setProducts((prev) =>
      prev.map((p) => (p.id === rewardId ? { ...p, stock: newStock } : p))
    );
  };

  const handleCreatePurchaseOrder = async (data: any) => {
    const res = await fetch("/api/odoo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CREATE_PURCHASE_ORDER", ...data }),
    });
    if (!res.ok) throw new Error("Failed to create purchase order");
    await fetchData();
  };

  const handleReceivePurchaseOrder = async (poId: string) => {
    const res = await fetch("/api/odoo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "RECEIVE_PURCHASE_ORDER", poId }),
    });
    if (!res.ok) throw new Error("Could not receive the goods");
    await fetchData();
  };

  const handleAddChatterNote = async (orderId: string, content: string, type: "NOTE" | "ACTIVITY") => {
    const res = await fetch("/api/odoo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ADD_CHATTER_NOTE", orderId, content, type }),
    });
    if (!res.ok) throw new Error("Couldn't add the note");
  };

  const handleUpdateOpportunityStage = async (oppId: string, stage: string) => {
    const res = await fetch("/api/odoo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_CRM_STAGE", oppId, stage }),
    });
    if (!res.ok) throw new Error("Failed to update the stage");
    setOpportunities((prev) =>
      prev.map((o) => (o.id === oppId ? { ...o, stage: stage as any } : o))
    );
  };

  const handleClosePosSession = async (countedCash: number) => {
    const res = await fetch("/api/odoo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CLOSE_POS_SESSION", countedCash }),
    });
    if (!res.ok) throw new Error("Could not end shift");
    await fetchData();
  };

  const handleOpenPosSession = async (openingCash: number) => {
    const res = await fetch("/api/odoo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "OPEN_POS_SESSION", openingCash }),
    });
    if (!res.ok) throw new Error("Could not open the shift");
    await fetchData();
  };

  return (
    <div className="min-h-screen bg-[#F0F4F2] text-gray-900 flex flex-col font-sans">
      {/* Odoo Platform Green Navbar */}
      <OdooNavbar
        activeApp={activeApp}
        setActiveApp={setActiveApp}
        launcherOpen={launcherOpen}
        setLauncherOpen={setLauncherOpen}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        activeSubTab={activeSubTab}
        setActiveSubTab={setActiveSubTab}
        onRefresh={fetchData}
        isLoading={isLoading}
        user={user}
      />

      {/* Odoo App Launcher (Grid modal) */}
      <OdooAppLauncher
        isOpen={launcherOpen}
        onClose={() => setLauncherOpen(false)}
        activeApp={activeApp}
        onSelectApp={(app) => {
          setActiveApp(app);
          setActiveSubTab(
            app === "sales"
              ? "orders"
              : app === "pos"
              ? "cashier"
              : app === "purchase"
              ? "orders"
              : app === "inventory"
              ? "products"
              : app === "invoicing"
              ? "invoices"
              : app === "crm"
              ? "pipeline"
              : "company"
          );
          setSearchQuery("");
        }}
        stats={stats}
      />

      {/* Main View Area based on Active App */}
      <main className="flex-1 overflow-x-hidden">
        {activeApp === "sales" && (
          <SalesApp
            orders={orders}
            stats={stats}
            searchQuery={searchQuery}
            activeSubTab={activeSubTab}
            onUpdateFulfillment={handleUpdateFulfillment}
            onAddChatterNote={handleAddChatterNote}
          />
        )}

        {activeApp === "pos" && (
          <PosApp
            products={products}
            searchQuery={searchQuery}
            activeSubTab={activeSubTab}
            posSession={posSession}
            onPosCheckout={handlePosCheckout}
            onCloseSession={handleClosePosSession}
            onOpenSession={handleOpenPosSession}
          />
        )}

        {activeApp === "purchase" && (
          <PurchaseApp
            purchaseOrders={purchaseOrders}
            vendors={vendors}
            products={products}
            searchQuery={searchQuery}
            activeSubTab={activeSubTab}
            onCreatePurchaseOrder={handleCreatePurchaseOrder}
            onReceivePurchaseOrder={handleReceivePurchaseOrder}
          />
        )}

        {activeApp === "inventory" && (
          <InventoryApp
            products={products}
            stockMoves={stockMoves}
            stats={stats}
            searchQuery={searchQuery}
            activeSubTab={activeSubTab}
            onUpdateStock={handleUpdateStock}
          />
        )}

        {activeApp === "invoicing" && (
          <InvoicingApp
            invoices={invoices}
            transactions={transactions}
            journalEntries={journalEntries}
            totalRevenue={stats?.totalRevenue}
            totalPurchaseExpense={stats?.totalPurchaseExpense}
            searchQuery={searchQuery}
            activeSubTab={activeSubTab}
          />
        )}

        {activeApp === "crm" && (
          <CrmApp
            customers={customers}
            opportunities={opportunities}
            searchQuery={searchQuery}
            activeSubTab={activeSubTab}
            onUpdateOpportunityStage={handleUpdateOpportunityStage}
          />
        )}

        {activeApp === "wallet" && (
          <WalletApp
            activeSubTab={activeSubTab}
            setActiveSubTab={setActiveSubTab}
            user={user}
          />
        )}

        {activeApp === "channels" && (
          <ChannelsApp
            activeSubTab={activeSubTab}
            setActiveSubTab={setActiveSubTab}
            user={user}
          />
        )}

        {activeApp === "settings" && <SettingsApp />}
      </main>
    </div>
  );
}
