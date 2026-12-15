"use client";

import { useState } from "react";
import {
  Package,
  AlertTriangle,
  CheckCircle,
  Edit,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Warehouse,
  Boxes,
} from "lucide-react";
import type { OdooProduct, OdooStats, OdooStockMove } from "../types";
import { vnd } from "@/lib/odoo/money";

interface Props {
  products: OdooProduct[];
  stockMoves?: OdooStockMove[];
  stats: OdooStats | null;
  searchQuery: string;
  activeSubTab: string;
  onUpdateStock: (rewardId: string, newStock: number) => Promise<void>;
}

export function InventoryApp({
  products,
  stockMoves = [],
  stats,
  searchQuery,
  activeSubTab,
  onUpdateStock,
}: Props) {
  const [tab, setTab] = useState<"products" | "moves" | "locations">(
    activeSubTab === "moves"
      ? "moves"
      : activeSubTab === "locations"
      ? "locations"
      : "products"
  );
  const [filterMode, setFilterMode] = useState<"ALL" | "LOW_STOCK">("ALL");
  const [editingProduct, setEditingProduct] = useState<OdooProduct | null>(null);
  const [inputStock, setInputStock] = useState<number>(0);
  const [isUpdating, setIsUpdating] = useState(false);

  const filteredProducts = products.filter((p) => {
    if (filterMode === "LOW_STOCK" && (p.stock === null || p.stock >= 10)) {
      return false;
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = p.title.toLowerCase().includes(q);
      const matchCampaign = (p.campaigns?.title || "").toLowerCase().includes(q);
      if (!matchTitle && !matchCampaign) return false;
    }
    return true;
  });

  const filteredMoves = stockMoves.filter((m) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return m.ref.toLowerCase().includes(q) || m.productName.toLowerCase().includes(q);
  });

  const handleOpenStockModal = (product: OdooProduct) => {
    setEditingProduct(product);
    setInputStock(product.stock ?? 0);
  };

  const handleSaveStock = async () => {
    if (!editingProduct) return;
    try {
      setIsUpdating(true);
      await onUpdateStock(editingProduct.id, inputStock);
      setEditingProduct(null);
    } catch (err: any) {
      alert("Error updating stock: " + (err?.message || ""));
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Inventory KPI Header */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Total items (SKU)
          </div>
          <div className="mt-1 text-2xl font-bold text-gray-900">{products.length}</div>
          <div className="mt-1 text-xs text-gray-500">Items & gifts</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Low-stock alerts
          </div>
          <div className="mt-1 text-2xl font-bold text-amber-600">
            {stats?.lowStockCount || 0}
          </div>
          <div className="mt-1 text-xs text-amber-600 font-medium flex items-center gap-1">
            <AlertTriangle className="h-3 w-3" /> Stock &lt; 10 items
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Stock transfer slips
          </div>
          <div className="mt-1 text-2xl font-bold text-pgreen">{stockMoves.length}</div>
          <div className="mt-1 text-xs text-emerald-600 font-medium flex items-center gap-1">
            <CheckCircle className="h-3 w-3" /> History recorded
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Storage locations
          </div>
          <div className="mt-1 text-base font-bold text-gray-900">3 warehouse locations</div>
          <div className="mt-1 text-xs text-gray-500">Main warehouse, Online warehouse, Scrap</div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-2.5 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTab("products")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
              tab === "products"
                ? "bg-pgreen text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Products & stock ({products.length})
          </button>
          <button
            onClick={() => setTab("moves")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
              tab === "moves"
                ? "bg-pgreen text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Goods in / out slips ({stockMoves.length})
          </button>
          <button
            onClick={() => setTab("locations")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
              tab === "locations"
                ? "bg-pgreen text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Locations & lots
          </button>
        </div>

        {tab === "products" && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilterMode("ALL")}
              className={`px-2.5 py-1 text-xs rounded-md ${
                filterMode === "ALL" ? "font-bold text-pgreen" : "text-gray-500"
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilterMode("LOW_STOCK")}
              className={`px-2.5 py-1 text-xs rounded-md ${
                filterMode === "LOW_STOCK" ? "font-bold text-amber-600" : "text-gray-500"
              }`}
            >
              Low-stock alerts ({stats?.lowStockCount || 0})
            </button>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      {tab === "products" ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Item / reward name</th>
                  <th className="py-3 px-4">Owning campaign</th>
                  <th className="py-3 px-4 text-right">Retail price</th>
                  <th className="py-3 px-4 text-center">Current stock</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Stocktake / Adjustment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-gray-400">
                      No matching items
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => {
                    const stock = p.stock;
                    const isOut = stock !== null && stock <= 0;
                    const isLow = stock !== null && stock > 0 && stock < 10;

                    return (
                      <tr key={p.id} className="hover:bg-emerald-50/20 transition">
                        <td className="py-3 px-4 font-mono font-bold text-pgreen">
                          {p.sku || `SKU-${p.id.slice(-6).toUpperCase()}`}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-gray-900">{p.title}</div>
                          <div className="text-[0.625rem] text-gray-400 font-mono mt-0.5">
                            {p.location || "Central warehouse"} • {p.lot || "LOT-STD"}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-gray-600 truncate max-w-xs">
                          {p.campaigns?.title || "Standalone product"}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-gray-900">
                          {vnd(Number(p.price || 0))}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-sm">
                          {stock !== null ? stock : "—"}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {isOut ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[0.6875rem] font-semibold text-rose-700 border border-rose-200">
                              Out of stock
                            </span>
                          ) : isLow ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[0.6875rem] font-semibold text-amber-700 border border-amber-200">
                              Low stock ({stock})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[0.6875rem] font-semibold text-emerald-700 border border-emerald-200">
                              In stock ({stock ?? "∞"})
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => handleOpenStockModal(p)}
                            className="inline-flex items-center gap-1 rounded-lg bg-gray-100 hover:bg-pgreen/10 hover:text-pgreen px-2.5 py-1 text-xs font-semibold text-gray-700 transition"
                          >
                            <Edit className="h-3 w-3" />
                            <span>Adjust</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === "moves" ? (
        /* Stock Moves View */
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-4">Document code (Ref)</th>
                  <th className="py-3 px-4">Transfer type</th>
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4 text-center">Quantity</th>
                  <th className="py-3 px-4">From location</th>
                  <th className="py-3 px-4">To location</th>
                  <th className="py-3 px-4 text-center">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredMoves.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-gray-400">
                      No goods in/out slips yet
                    </td>
                  </tr>
                ) : (
                  filteredMoves.map((m) => (
                    <tr key={m.id} className="hover:bg-emerald-50/20 transition">
                      <td className="py-3 px-4 font-mono font-bold text-pgreen">
                        {m.ref}
                      </td>
                      <td className="py-3 px-4">
                        {m.type === "IN" ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <ArrowDownLeft className="h-3.5 w-3.5" /> Goods in
                          </span>
                        ) : m.type === "OUT" ? (
                          <span className="inline-flex items-center gap-1 text-blue-700 font-semibold">
                            <ArrowUpRight className="h-3.5 w-3.5" /> Delivery out
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                            <RefreshCw className="h-3.5 w-3.5" /> Stocktake adjustment
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-medium text-gray-900">{m.productName}</td>
                      <td className="py-3 px-4 text-center font-bold text-gray-900">
                        {m.type === "IN" ? `+${m.qty}` : m.type === "OUT" ? `-${m.qty}` : m.qty}
                      </td>
                      <td className="py-3 px-4 text-gray-600">{m.sourceLocation}</td>
                      <td className="py-3 px-4 text-gray-600">{m.destLocation}</td>
                      <td className="py-3 px-4 text-center text-gray-400 font-mono">
                        {new Date(m.date).toLocaleString("vi-VN")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Locations & Lots Management */
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-gray-900">
              <Warehouse className="h-5 w-5 text-pgreen" />
              <span>Central warehouse (WH-MAIN)</span>
            </div>
            <p className="text-xs text-gray-500">
              Main storage location in District 1, Ho Chi Minh City. Used for POS retail orders and nationwide shipping.
            </p>
            <div className="pt-2 text-xs font-semibold text-emerald-700">
              ✓ Active • 95% capacity
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-gray-900">
              <Boxes className="h-5 w-5 text-blue-600" />
              <span>Online warehouse (WH-ONLINE)</span>
            </div>
            <p className="text-xs text-gray-500">
              Packing zone that ships online gift orders through GHTK / ViettelPost.
            </p>
            <div className="pt-2 text-xs font-semibold text-blue-700">
              ✓ Active • Stock deducts automatically
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-gray-900">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              <span>Damaged / Defective warehouse (WH-SCRAP)</span>
            </div>
            <p className="text-xs text-gray-500">
              Quarantine area for items broken in transit or past their use-by date.
            </p>
            <div className="pt-2 text-xs font-semibold text-amber-700">
              ✓ Monthly stocktake
            </div>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setEditingProduct(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">Adjust inventory</h3>
              <button
                onClick={() => setEditingProduct(null)}
                className="text-gray-400 hover:text-gray-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <div className="font-semibold text-gray-900">{editingProduct.title}</div>
              <div className="text-gray-500">Price: {vnd(Number(editingProduct.price || 0))}</div>

              <div className="pt-2">
                <label className="block text-gray-700 font-medium mb-1.5">
                  New on-hand quantity:
                </label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setInputStock((prev) => Math.max(0, prev - 1))}
                    className="h-9 w-9 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center font-bold text-gray-700"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="0"
                    value={inputStock}
                    onChange={(e) => setInputStock(Math.max(0, Number(e.target.value) || 0))}
                    className="flex-1 h-9 rounded-lg border border-gray-300 text-center text-sm font-bold text-gray-900"
                  />
                  <button
                    onClick={() => setInputStock((prev) => prev + 1)}
                    className="h-9 w-9 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center font-bold text-gray-700"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 flex gap-2">
              <button
                onClick={() => setEditingProduct(null)}
                className="flex-1 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 transition"
              >
                Cancel
              </button>
              <button
                disabled={isUpdating}
                onClick={handleSaveStock}
                className="flex-1 py-2 rounded-xl bg-pgreen hover:brightness-95 text-white text-xs font-bold transition shadow disabled:opacity-50"
              >
                {isUpdating ? "Saving..." : "Update stock"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
