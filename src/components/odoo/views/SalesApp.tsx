"use client";

import { useState, useMemo } from "react";
import {
  List,
  Kanban,
  CheckCircle,
  Clock,
  Truck,
  PackageCheck,
  Eye,
  MessageSquare,
  Send,
  Download,
  Printer,
  Calendar,
  BarChart2,
  TrendingUp,
  FileSpreadsheet,
} from "lucide-react";
import type { OdooOrder, OdooStats } from "../types";
import { vnd } from "@/lib/odoo/money";
import { exportToCsv } from "@/lib/odoo/export-csv";
import { ShippingLabelModal } from "./ShippingLabelModal";

interface Props {
  orders: OdooOrder[];
  stats: OdooStats | null;
  searchQuery: string;
  activeSubTab: string;
  onUpdateFulfillment: (pledgeId: string, status: string) => Promise<void>;
  onAddChatterNote?: (orderId: string, content: string, type: "NOTE" | "ACTIVITY") => Promise<void>;
}

export function SalesApp({
  orders,
  stats,
  searchQuery,
  activeSubTab,
  onUpdateFulfillment,
  onAddChatterNote,
}: Props) {
  const [viewMode, setViewMode] = useState<"list" | "kanban">(
    activeSubTab === "kanban" ? "kanban" : "list"
  );
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [dateFilter, setDateFilter] = useState<"ALL" | "TODAY" | "WEEK" | "MONTH">("ALL");
  const [selectedOrder, setSelectedOrder] = useState<OdooOrder | null>(null);
  const [shippingLabelOrder, setShippingLabelOrder] = useState<OdooOrder | null>(null);
  const [updating, setUpdating] = useState(false);
  const [chatterInput, setChatterInput] = useState("");
  const [chatterType, setChatterType] = useState<"NOTE" | "ACTIVITY">("NOTE");
  const [submittingChatter, setSubmittingChatter] = useState(false);

  // Filter orders by Status, Date & Search Query
  const filteredOrders = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);

    return orders.filter((o) => {
      // Status
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;

      // Date filter
      const oDate = new Date(o.createdAt);
      if (dateFilter === "TODAY" && o.createdAt.slice(0, 10) !== todayStr) return false;
      if (dateFilter === "WEEK" && oDate < sevenDaysAgo) return false;
      if (dateFilter === "MONTH" && oDate < thirtyDaysAgo) return false;

      // Search query
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const code = (o.transferCode || o.id).toLowerCase();
        const backer = (o.backerName || o.users?.name || "").toLowerCase();
        const title = (o.campaigns?.title || o.rewards?.title || "").toLowerCase();
        if (!code.includes(q) && !backer.includes(q) && !title.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [orders, statusFilter, dateFilter, searchQuery]);

  // Analytics: 7-Day Daily Revenue Bar Chart Calculation
  const dailyRevenueData = useMemo(() => {
    const days: { label: string; dateStr: string; amount: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const dayLabel = `${d.getDate()}/${d.getMonth() + 1}`;
      days.push({ label: dayLabel, dateStr, amount: 0 });
    }

    orders.forEach((o) => {
      if (o.status === "SUCCESS") {
        const orderDateStr = o.createdAt.slice(0, 10);
        const hit = days.find((d) => d.dateStr === orderDateStr);
        if (hit) {
          hit.amount += Number(o.amount || 0);
        }
      }
    });

    const maxAmount = Math.max(1, ...days.map((d) => d.amount));
    return { days, maxAmount };
  }, [orders]);

  // Analytics: Top 5 Best-Selling Products
  const topProducts = useMemo(() => {
    const productMap = new Map<string, { title: string; count: number; total: number }>();
    orders.forEach((o) => {
      if (o.status === "SUCCESS") {
        const title = o.rewards?.title || o.campaigns?.title || "Support the project";
        const current = productMap.get(title) || { title, count: 0, total: 0 };
        current.count += 1;
        current.total += Number(o.amount || 0);
        productMap.set(title, current);
      }
    });

    return Array.from(productMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [orders]);

  // CSV Export Action
  const handleExportCsv = () => {
    const headers = [
      "Order number",
      "Customer",
      "Email",
      "Product / Campaign",
      "Amount (VND)",
      "Payment status",
      "Shipment progress",
      "Method",
      "Created date",
    ];

    const rows = filteredOrders.map((o) => [
      o.transferCode || o.id,
      o.backerName || o.users?.name || "Retail customer",
      o.users?.email || "",
      o.rewards?.title || o.campaigns?.title || "Support the project",
      Number(o.amount || 0),
      o.status,
      o.fulfillmentStatus || "UNFULFILLED",
      o.paymentMethod,
      new Date(o.createdAt).toLocaleString("vi-VN"),
    ]);

    exportToCsv("Odoo_DonHang_TuTeFund", headers, rows);
  };

  const handleAdvanceFulfillment = async (pledgeId: string, nextStatus: string) => {
    try {
      setUpdating(true);
      await onUpdateFulfillment(pledgeId, nextStatus);
      if (selectedOrder && selectedOrder.id === pledgeId) {
        setSelectedOrder({ ...selectedOrder, fulfillmentStatus: nextStatus });
      }
    } finally {
      setUpdating(false);
    }
  };

  const handleSendChatter = async () => {
    if (!selectedOrder || !chatterInput.trim() || !onAddChatterNote) return;
    try {
      setSubmittingChatter(true);
      await onAddChatterNote(selectedOrder.id, chatterInput.trim(), chatterType);
      const newNote = {
        id: `local-${Date.now()}`,
        orderId: selectedOrder.id,
        authorName: "Admin",
        content: chatterInput.trim(),
        createdAt: new Date().toISOString(),
        type: chatterType,
      };
      setSelectedOrder({
        ...selectedOrder,
        chatter: [...(selectedOrder.chatter || []), newNote],
      });
      setChatterInput("");
    } finally {
      setSubmittingChatter(false);
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Total revenue
          </div>
          <div className="mt-1 text-xl md:text-2xl font-bold text-pgreen">
            {vnd(stats?.totalRevenue || 0)}
          </div>
          <div className="mt-1 text-xs text-emerald-600 font-medium flex items-center gap-1">
            <CheckCircle className="h-3 w-3" /> Settled successfully
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Completed orders
          </div>
          <div className="mt-1 text-xl md:text-2xl font-bold text-gray-900">
            {stats?.paidOrdersCount || 0}
          </div>
          <div className="mt-1 text-xs text-gray-500">Valid orders</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Awaiting payment
          </div>
          <div className="mt-1 text-xl md:text-2xl font-bold text-amber-600">
            {stats?.pendingOrdersCount || 0}
          </div>
          <div className="mt-1 text-xs text-amber-600 font-medium flex items-center gap-1">
            <Clock className="h-3 w-3" /> Awaiting VietQR transfer
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Total orders
          </div>
          <div className="mt-1 text-xl md:text-2xl font-bold text-gray-900">
            {orders.length}
          </div>
          <div className="mt-1 text-xs text-gray-500">All orders in the system</div>
        </div>
      </div>

      {/* Visual Analytics: 7-Day Revenue Bar Chart & Top 5 Best Sellers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 7-Day Daily Revenue Bar Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <BarChart2 className="h-4 w-4 text-pgreen" />
              <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800">
                Revenue, last 7 days
              </h3>
            </div>
            <span className="text-[0.6875rem] text-gray-400">In real time</span>
          </div>

          <div className="pt-4 flex items-end justify-between gap-3 h-44">
            {dailyRevenueData.days.map((d, idx) => {
              const heightPercent = Math.max(8, Math.round((d.amount / dailyRevenueData.maxAmount) * 100));
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1 group">
                  <span className="text-[0.5625rem] font-bold text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                    {vnd(d.amount)}
                  </span>
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className="w-full max-w-[42px] rounded-t-lg bg-gradient-to-t from-pgreen to-fgreen group-hover:opacity-90 transition-all shadow-sm"
                  ></div>
                  <span className="text-[0.625rem] font-semibold text-gray-600 mt-1">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top 5 Best Sellers */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-pgreen" />
              <h3 className="font-bold text-xs uppercase tracking-wider text-gray-800">
                Best-selling items
              </h3>
            </div>
            <span className="text-[0.6875rem] text-gray-400">High sales</span>
          </div>

          <div className="pt-2 space-y-3 flex-1 flex flex-col justify-center">
            {topProducts.length === 0 ? (
              <div className="text-center py-6 text-gray-400 text-xs">No sales data yet</div>
            ) : (
              topProducts.map((p, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-gray-800 truncate max-w-[170px]">
                      {idx + 1}. {p.title}
                    </span>
                    <span className="font-bold text-pgreen">{vnd(p.total)}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-gray-100 overflow-hidden">
                    <div
                      style={{
                        width: `${Math.min(100, Math.round((p.total / (topProducts[0]?.total || 1)) * 100))}%`,
                      }}
                      className="h-full bg-pgreen rounded-full"
                    ></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Control Panel: Filters, Date Range, Excel Export, Views */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
        {/* Status & Date Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status filters */}
          <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setStatusFilter("ALL")}
              className={`px-2.5 py-1 text-xs font-semibold rounded ${
                statusFilter === "ALL" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"
              }`}
            >
              All ({orders.length})
            </button>
            <button
              onClick={() => setStatusFilter("SUCCESS")}
              className={`px-2.5 py-1 text-xs font-semibold rounded ${
                statusFilter === "SUCCESS" ? "bg-emerald-600 text-white shadow-sm" : "text-gray-600"
              }`}
            >
              Paid
            </button>
            <button
              onClick={() => setStatusFilter("PENDING")}
              className={`px-2.5 py-1 text-xs font-semibold rounded ${
                statusFilter === "PENDING" ? "bg-amber-600 text-white shadow-sm" : "text-gray-600"
              }`}
            >
              Awaiting payment
            </button>
          </div>

          {/* Date range filter */}
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as any)}
            className="h-7 text-xs bg-gray-50 border border-gray-200 rounded-lg px-2 text-gray-700 outline-none"
          >
            <option value="ALL">All time</option>
            <option value="TODAY">Today</option>
            <option value="WEEK">Last 7 days</option>
            <option value="MONTH">Past 30 days</option>
          </select>
        </div>

        {/* Right actions: Export CSV & View switcher */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 h-7 px-3 rounded-lg bg-gray-100 hover:bg-pgreen/10 hover:text-pgreen text-gray-700 text-xs font-semibold transition"
            title="Download all orders as an Excel file (CSV)"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Excel</span>
          </button>

          <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setViewMode("list")}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition ${
                viewMode === "list"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
            <button
              onClick={() => setViewMode("kanban")}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition ${
                viewMode === "kanban"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              <span>Kanban</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main View Area */}
      {viewMode === "list" ? (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-4">Order code (Ref)</th>
                  <th className="py-3 px-4">Customer / Backer</th>
                  <th className="py-3 px-4">Product / Gift</th>
                  <th className="py-3 px-4 text-right">Total amount</th>
                  <th className="py-3 px-4 text-center">Payment</th>
                  <th className="py-3 px-4 text-center">Shipping (Fulfillment)</th>
                  <th className="py-3 px-4 text-center">Print A6 waybill</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-gray-400">
                      No orders match this filter
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => {
                    const isSuccess = order.status === "SUCCESS";
                    const isPending = order.status === "PENDING";
                    const code = order.transferCode || order.id.slice(-8).toUpperCase();
                    const customerName = order.backerName || order.users?.name || "Retail customer";

                    return (
                      <tr
                        key={order.id}
                        className="hover:bg-emerald-50/20 transition-colors cursor-pointer"
                        onClick={() => setSelectedOrder(order)}
                      >
                        <td className="py-3 px-4 font-mono font-bold text-pgreen">
                          {code}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-gray-900">{customerName}</div>
                          {order.users?.email && (
                            <div className="text-[0.6875rem] text-gray-400">{order.users.email}</div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-gray-900 font-medium truncate max-w-xs">
                            {order.rewards?.title || order.campaigns?.title || "Support the project"}
                          </div>
                          {order.campaigns?.title && order.rewards?.title && (
                            <div className="text-[0.6875rem] text-gray-400 truncate max-w-xs">
                              {order.campaigns.title}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-gray-900">
                          {vnd(Number(order.amount || 0))}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {isSuccess ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-emerald-700 border border-emerald-200">
                              <CheckCircle className="h-3 w-3" /> Paid
                            </span>
                          ) : isPending ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-amber-700 border border-amber-200">
                              <Clock className="h-3 w-3" /> Awaiting transfer
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-[0.6875rem] font-medium text-gray-600">
                              {order.status}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {order.fulfillmentStatus === "DELIVERED" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-emerald-700 border border-emerald-200">
                              <PackageCheck className="h-3 w-3" /> Received
                            </span>
                          ) : order.fulfillmentStatus === "SHIPPED" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-blue-700 border border-blue-200">
                              <Truck className="h-3 w-3" /> In transit
                            </span>
                          ) : order.fulfillmentStatus === "PROCESSING" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-purple-700 border border-purple-200">
                              Packing
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-[0.6875rem] text-gray-500">
                              Preparing
                            </span>
                          )}
                        </td>
                        {/* Waybill Print Column */}
                        <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => setShippingLabelOrder(order)}
                            className="inline-flex items-center gap-1 rounded-lg bg-gray-50 hover:bg-emerald-50 hover:text-pgreen border border-gray-200 px-2 py-1 text-[0.6875rem] font-semibold text-gray-700 transition"
                            title="Print A6 waybill label for the package (Waybill)"
                          >
                            <Printer className="h-3 w-3" />
                            <span>In A6</span>
                          </button>
                        </td>
                        <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => setSelectedOrder(order)}
                            className="inline-flex items-center gap-1 rounded bg-gray-100 hover:bg-pgreen/10 hover:text-pgreen px-2 py-1 text-[0.6875rem] font-medium text-gray-700 transition"
                          >
                            <Eye className="h-3 w-3" /> View & message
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
      ) : (
        /* Odoo Kanban View */
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { id: "UNFULFILLED", title: "Preparing", color: "border-gray-300 bg-gray-50" },
            { id: "PROCESSING", title: "Packing", color: "border-purple-300 bg-purple-50/30" },
            { id: "SHIPPED", title: "Delivering", color: "border-blue-300 bg-blue-50/30" },
            { id: "DELIVERED", title: "Delivered successfully", color: "border-emerald-300 bg-emerald-50/30" },
          ].map((column) => {
            const columnOrders = filteredOrders.filter(
              (o) => (o.fulfillmentStatus || "UNFULFILLED") === column.id
            );

            return (
              <div
                key={column.id}
                className={`rounded-xl border ${column.color} p-3 flex flex-col min-h-[400px]`}
              >
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-200">
                  <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                    {column.title}
                  </h3>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-gray-600 shadow-sm">
                    {columnOrders.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1 overflow-y-auto">
                  {columnOrders.map((order) => {
                    const code = order.transferCode || order.id.slice(-8).toUpperCase();
                    return (
                      <div
                        key={order.id}
                        onClick={() => setSelectedOrder(order)}
                        className="rounded-lg bg-white p-3 border border-gray-200 shadow-sm hover:shadow-md hover:border-pgreen transition cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-pgreen">{code}</span>
                          <span className="font-semibold text-gray-900">
                            {vnd(Number(order.amount || 0))}
                          </span>
                        </div>
                        <div className="text-xs font-medium text-gray-800 mt-1.5 truncate">
                          {order.backerName || order.users?.name || "Retail customer"}
                        </div>
                        <div className="text-[0.6875rem] text-gray-500 truncate mt-0.5">
                          {order.rewards?.title || order.campaigns?.title || "Support the project"}
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[0.625rem]">
                          <span className="rounded bg-gray-100 px-1.5 py-0.5 text-gray-600 font-medium">
                            {order.paymentMethod}
                          </span>
                          <span className="text-gray-400">
                            {new Date(order.createdAt).toLocaleDateString("vi-VN")}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Order Detail Modal with Odoo Chatter */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl relative flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <span className="text-xs font-mono font-bold text-pgreen">
                  {selectedOrder.transferCode || selectedOrder.id}
                </span>
                <h3 className="text-base font-bold text-gray-900 mt-0.5">Order details</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShippingLabelOrder(selectedOrder)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-pgreen hover:text-white text-xs font-bold text-gray-700 transition"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print A6 waybill</span>
                </button>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="text-gray-400 hover:text-gray-600 text-lg font-bold"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Order Info */}
            <div className="py-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 pb-3 border-b border-gray-100">
                <div>
                  <span className="text-gray-500">Customer / Backer:</span>
                  <div className="font-semibold text-gray-900 text-sm mt-0.5">
                    {selectedOrder.backerName || selectedOrder.users?.name || "Retail customer"}
                  </div>
                  <div className="text-gray-500 mt-0.5">{selectedOrder.users?.email || "—"}</div>
                </div>

                <div className="text-right">
                  <span className="text-gray-500">Amount:</span>
                  <div className="font-black text-lg text-pgreen">
                    {vnd(Number(selectedOrder.amount || 0))}
                  </div>
                  <div className="font-medium text-gray-700 mt-0.5">
                    Method: {selectedOrder.paymentMethod}
                  </div>
                </div>
              </div>

              {/* Fulfillment Actions */}
              <div>
                <div className="text-xs font-semibold text-gray-700 mb-2">
                  Update delivery progress:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    disabled={updating}
                    onClick={() => handleAdvanceFulfillment(selectedOrder.id, "PROCESSING")}
                    className={`py-2 px-2.5 rounded-lg text-xs font-medium border transition ${
                      selectedOrder.fulfillmentStatus === "PROCESSING"
                        ? "bg-purple-600 text-white border-purple-600"
                        : "border-gray-200 hover:bg-gray-50 text-gray-700"
                    }`}
                  >
                    1. Packed
                  </button>
                  <button
                    disabled={updating}
                    onClick={() => handleAdvanceFulfillment(selectedOrder.id, "SHIPPED")}
                    className={`py-2 px-2.5 rounded-lg text-xs font-medium border transition ${
                      selectedOrder.fulfillmentStatus === "SHIPPED"
                        ? "bg-blue-600 text-white border-blue-600"
                        : "border-gray-200 hover:bg-gray-50 text-gray-700"
                    }`}
                  >
                    2. In transit
                  </button>
                  <button
                    disabled={updating}
                    onClick={() => handleAdvanceFulfillment(selectedOrder.id, "DELIVERED")}
                    className={`py-2 px-2.5 rounded-lg text-xs font-medium border transition ${
                      selectedOrder.fulfillmentStatus === "DELIVERED"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "border-gray-200 hover:bg-gray-50 text-gray-700"
                    }`}
                  >
                    3. Delivered
                  </button>
                  <button
                    disabled={updating}
                    onClick={() => handleAdvanceFulfillment(selectedOrder.id, "CANCELLED")}
                    className="py-2 px-2.5 rounded-lg text-xs font-medium border border-rose-200 text-rose-600 hover:bg-rose-50 transition"
                  >
                    Cancel order
                  </button>
                </div>
              </div>

              {/* Odoo Chatter Section */}
              <div className="pt-4 border-t border-gray-100">
                <div className="flex items-center gap-2 mb-3">
                  <MessageSquare className="h-4 w-4 text-pgreen" />
                  <span className="font-bold text-xs text-gray-900 uppercase tracking-wider">
                    Odoo Chatter (Internal notes & activity)
                  </span>
                </div>

                {/* Chatter Input */}
                <div className="bg-gray-50 rounded-xl p-3 border border-gray-200 space-y-2">
                  <div className="flex items-center gap-2 text-[0.6875rem]">
                    <button
                      type="button"
                      onClick={() => setChatterType("NOTE")}
                      className={`px-2.5 py-1 rounded font-semibold transition ${
                        chatterType === "NOTE"
                          ? "bg-pgreen text-white"
                          : "bg-white text-gray-600 border border-gray-200"
                      }`}
                    >
                      Internal note
                    </button>
                    <button
                      type="button"
                      onClick={() => setChatterType("ACTIVITY")}
                      className={`px-2.5 py-1 rounded font-semibold transition ${
                        chatterType === "ACTIVITY"
                          ? "bg-blue-600 text-white"
                          : "bg-white text-gray-600 border border-gray-200"
                      }`}
                    >
                      Schedule activity
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={
                        chatterType === "NOTE"
                          ? "Write a note for coworkers (e.g. Customer asked for delivery after 18:00)..."
                          : "Schedule a reminder (e.g. Call to confirm the order at 9 a.m.)..."
                      }
                      value={chatterInput}
                      onChange={(e) => setChatterInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSendChatter()}
                      className="flex-1 h-8 rounded-lg border border-gray-300 bg-white px-3 text-xs outline-none focus:border-pgreen"
                    />
                    <button
                      disabled={submittingChatter || !chatterInput.trim()}
                      onClick={handleSendChatter}
                      className="h-8 px-3 rounded-lg bg-pgreen hover:brightness-95 text-white text-xs font-bold transition flex items-center gap-1 disabled:opacity-50"
                    >
                      <Send className="h-3 w-3" />
                      <span>Send</span>
                    </button>
                  </div>
                </div>

                {/* Chatter History Feed */}
                <div className="mt-3 space-y-2 max-h-48 overflow-y-auto pr-1">
                  {(!selectedOrder.chatter || selectedOrder.chatter.length === 0) ? (
                    <div className="py-4 text-center text-[0.6875rem] text-gray-400">
                      No internal notes for this order yet
                    </div>
                  ) : (
                    selectedOrder.chatter.map((note) => (
                      <div
                        key={note.id}
                        className="p-2.5 rounded-lg border border-gray-100 bg-white text-xs space-y-1 shadow-2xs"
                      >
                        <div className="flex items-center justify-between text-[0.6875rem] text-gray-400">
                          <span className="font-semibold text-gray-700 flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-pgreen"></span>
                            {note.authorName}
                          </span>
                          <span>{new Date(note.createdAt).toLocaleString("vi-VN")}</span>
                        </div>
                        <p className="text-gray-800 text-xs">{note.content}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shipping Label A6 Waybill Modal */}
      {shippingLabelOrder && (
        <ShippingLabelModal
          isOpen={true}
          onClose={() => setShippingLabelOrder(null)}
          orderCode={shippingLabelOrder.transferCode || shippingLabelOrder.id}
          recipientName={shippingLabelOrder.backerName || shippingLabelOrder.users?.name || "Customer"}
          recipientPhone={shippingLabelOrder.users?.phone || "0908 555 777"}
          recipientAddress="128 Dien Bien Phu, Ward 15, Binh Thanh, Ho Chi Minh City"
          itemName={shippingLabelOrder.rewards?.title || shippingLabelOrder.campaigns?.title || "Appreciation gift"}
          itemQty={1}
          isPaid={shippingLabelOrder.status === "SUCCESS"}
          codAmount={shippingLabelOrder.status === "SUCCESS" ? 0 : Number(shippingLabelOrder.amount || 0)}
        />
      )}
    </div>
  );
}
