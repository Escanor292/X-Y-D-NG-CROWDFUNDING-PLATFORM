"use client";

import { useState } from "react";
import {
  ShoppingCart,
  Plus,
  CheckCircle,
  Truck,
  Building2,
  Phone,
  Mail,
  MapPin,
  Clock,
  PackagePlus,
} from "lucide-react";
import type { OdooPurchaseOrder, OdooVendor, OdooProduct } from "../types";
import { vnd } from "@/lib/odoo/money";

interface Props {
  purchaseOrders: OdooPurchaseOrder[];
  vendors: OdooVendor[];
  products: OdooProduct[];
  searchQuery: string;
  activeSubTab: string;
  onCreatePurchaseOrder: (data: any) => Promise<any>;
  onReceivePurchaseOrder: (poId: string) => Promise<any>;
}

export function PurchaseApp({
  purchaseOrders,
  vendors,
  products,
  searchQuery,
  activeSubTab,
  onCreatePurchaseOrder,
  onReceivePurchaseOrder,
}: Props) {
  const [tab, setTab] = useState<"orders" | "vendors">(
    activeSubTab === "vendors" ? "vendors" : "orders"
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receivingPoId, setReceivingPoId] = useState<string | null>(null);

  // Form states for creating PO
  const [selectedVendor, setSelectedVendor] = useState<string>(vendors[0]?.name || "");
  const [lines, setLines] = useState<{ rewardId?: string; name: string; qty: number; unitCost: number }[]>([
    { rewardId: products[0]?.id, name: products[0]?.title || "Sample goods", qty: 50, unitCost: 80000 },
  ]);
  const [notes, setNotes] = useState("");

  const filteredOrders = purchaseOrders.filter((po) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return po.poNumber.toLowerCase().includes(q) || po.vendorName.toLowerCase().includes(q);
  });

  const filteredVendors = vendors.filter((v) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return v.name.toLowerCase().includes(q) || v.contactPerson.toLowerCase().includes(q);
  });

  const handleAddLine = () => {
    setLines([...lines, { name: "New product", qty: 20, unitCost: 50000 }]);
  };

  const handleUpdateLine = (index: number, field: string, val: any) => {
    const updated = [...lines];
    updated[index] = { ...updated[index], [field]: val };
    setLines(updated);
  };

  const handleRemoveLine = (index: number) => {
    setLines(lines.filter((_, i) => i !== index));
  };

  const handleCreatePo = async () => {
    try {
      setIsSubmitting(true);
      const vendorObj = vendors.find((v) => v.name === selectedVendor);
      await onCreatePurchaseOrder({
        vendorName: selectedVendor,
        vendorPhone: vendorObj?.phone,
        lines,
        notes,
      });
      setModalOpen(false);
    } catch (err: any) {
      alert("Error creating purchase: " + (err?.message || ""));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReceiveGoods = async (poId: string) => {
    try {
      setReceivingPoId(poId);
      await onReceivePurchaseOrder(poId);
      alert("Goods received! Inventory and the accounting ledger were updated automatically.");
    } catch (err: any) {
      alert("Error receiving stock: " + (err?.message || ""));
    } finally {
      setReceivingPoId(null);
    }
  };

  const totalPoExpense = purchaseOrders.reduce((s, p) => s + p.totalAmount, 0);

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Total purchase spend
          </div>
          <div className="mt-1 text-2xl font-bold text-gray-900">
            {vnd(totalPoExpense)}
          </div>
          <div className="mt-1 text-xs text-gray-500">{purchaseOrders.length} purchase orders</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Partner supplier
          </div>
          <div className="mt-1 text-2xl font-bold text-pgreen">
            {vendors.length} workshops & companies
          </div>
          <div className="mt-1 text-xs text-emerald-600 font-medium flex items-center gap-1">
            <CheckCircle className="h-3 w-3" /> Linked contracts
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Awaiting stock-in
          </div>
          <div className="mt-1 text-2xl font-bold text-amber-600">
            {purchaseOrders.filter((p) => p.status === "CONFIRMED").length}
          </div>
          <div className="mt-1 text-xs text-amber-600 font-medium flex items-center gap-1">
            <Truck className="h-3 w-3" /> In transit to the warehouse
          </div>
        </div>
      </div>

      {/* Control Bar & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTab("orders")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              tab === "orders"
                ? "bg-pgreen text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Purchase orders ({purchaseOrders.length})
          </button>
          <button
            onClick={() => setTab("vendors")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              tab === "vendors"
                ? "bg-pgreen text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Supplier directory ({vendors.length})
          </button>
        </div>

        {tab === "orders" && (
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-pgreen to-fgreen hover:opacity-95 text-white text-xs font-bold shadow-sm transition"
          >
            <Plus className="h-4 w-4" />
            <span>Create purchase order (PO)</span>
          </button>
        )}
      </div>

      {/* Content View */}
      {tab === "orders" ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-4">PO number</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">Ordered product</th>
                  <th className="py-3 px-4 text-right">Total value</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Stock-in action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">
                      No purchase orders yet
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((po) => {
                    const isReceived = po.status === "RECEIVED";
                    const isConfirmed = po.status === "CONFIRMED";

                    return (
                      <tr key={po.id} className="hover:bg-emerald-50/20 transition">
                        <td className="py-3 px-4 font-mono font-bold text-pgreen">
                          {po.poNumber}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-gray-900">{po.vendorName}</div>
                          {po.vendorPhone && (
                            <div className="text-[0.6875rem] text-gray-400">{po.vendorPhone}</div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-gray-900 font-medium">
                            {po.lines.map((l) => `${l.name} (x${l.qty})`).join(", ")}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-gray-900">
                          {vnd(po.totalAmount)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {isReceived ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[0.6875rem] font-semibold text-emerald-700 border border-emerald-200">
                              <CheckCircle className="h-3 w-3" /> Received into stock
                            </span>
                          ) : isConfirmed ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[0.6875rem] font-semibold text-blue-700 border border-blue-200">
                              <Clock className="h-3 w-3" /> In transit
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-[0.6875rem] text-gray-600">
                              {po.status}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {isReceived ? (
                            <span className="text-[0.6875rem] text-gray-400 font-medium">Finish</span>
                          ) : (
                            <button
                              disabled={receivingPoId === po.id}
                              onClick={() => handleReceiveGoods(po.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-pgreen hover:brightness-95 text-white px-2.5 py-1 text-xs font-semibold shadow-sm transition disabled:opacity-50"
                            >
                              <PackagePlus className="h-3 w-3" />
                              <span>{receivingPoId === po.id ? "Receiving..." : "Confirm stock receipt"}</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Vendors Directory */
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {filteredVendors.map((vendor) => (
            <div
              key={vendor.id}
              className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition space-y-3"
            >
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-50 text-pgreen flex items-center justify-center shrink-0">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-gray-900">{vendor.name}</h3>
                  <span className="inline-block mt-0.5 text-[0.625rem] font-semibold uppercase text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                    {vendor.category}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-gray-600 pt-2 border-t border-gray-100">
                <div className="flex items-center gap-2">
                  <span className="text-gray-400 font-medium">Contact:</span>
                  <span className="font-semibold text-gray-800">{vendor.contactPerson}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-3 w-3 text-gray-400" />
                  <span>{vendor.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-3 w-3 text-gray-400" />
                  <span className="truncate">{vendor.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-3 w-3 text-gray-400" />
                  <span className="truncate">{vendor.address}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Purchase Order Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">
                New purchase order
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Choose a supplier:
                </label>
                <select
                  value={selectedVendor}
                  onChange={(e) => setSelectedVendor(e.target.value)}
                  className="w-full h-8 px-2 rounded-lg border border-gray-300 text-xs bg-white"
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.name}>
                      {v.name} ({v.contactPerson})
                    </option>
                  ))}
                </select>
              </div>

              {/* Order Lines */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-gray-700 font-medium">Items on order:</label>
                  <button
                    type="button"
                    onClick={handleAddLine}
                    className="text-pgreen hover:underline font-semibold text-[0.6875rem]"
                  >
                    + Add line
                  </button>
                </div>

                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {lines.map((l, idx) => (
                    <div key={idx} className="flex gap-2 items-center bg-gray-50 p-2 rounded-lg">
                      <input
                        type="text"
                        placeholder="Item name"
                        value={l.name}
                        onChange={(e) => handleUpdateLine(idx, "name", e.target.value)}
                        className="flex-1 h-7 px-2 border rounded text-xs bg-white"
                      />
                      <input
                        type="number"
                        placeholder="Qty"
                        value={l.qty}
                        onChange={(e) => handleUpdateLine(idx, "qty", Number(e.target.value) || 1)}
                        className="w-16 h-7 px-2 border rounded text-xs text-right bg-white"
                      />
                      <input
                        type="number"
                        placeholder="Unit price"
                        value={l.unitCost}
                        onChange={(e) => handleUpdateLine(idx, "unitCost", Number(e.target.value) || 0)}
                        className="w-24 h-7 px-2 border rounded text-xs text-right bg-white"
                      />
                      {lines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(idx)}
                          className="text-rose-500 font-bold px-1"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-1">
                  Order notes:
                </label>
                <input
                  type="text"
                  placeholder="Deliver before the 15th, packed in a cardboard box..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full h-8 px-2 rounded-lg border border-gray-300 text-xs"
                />
              </div>

              <div className="pt-2 border-t border-gray-100 flex justify-between font-bold text-sm">
                <span>Order total:</span>
                <span className="text-pgreen">
                  {vnd(lines.reduce((s, l) => s + l.qty * l.unitCost, 0))}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 flex gap-2">
              <button
                onClick={() => setModalOpen(false)}
                className="flex-1 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 transition"
              >
                Cancel
              </button>
              <button
                disabled={isSubmitting}
                onClick={handleCreatePo}
                className="flex-1 py-2 rounded-xl bg-pgreen hover:brightness-95 text-white text-xs font-bold transition shadow disabled:opacity-50"
              >
                {isSubmitting ? "Creating..." : "Confirm order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

