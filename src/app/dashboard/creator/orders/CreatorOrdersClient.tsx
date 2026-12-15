"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, Download, Loader2, Package, Search, Truck } from "lucide-react";
import { toast } from "sonner";
import { formatVND } from "@/lib/utils";
import { fulfillmentLabel } from "@/lib/fulfillment-label";

export interface CreatorOrderRow {
  id: string;
  status: string;
  campaignTitle: string;
  rewardTitle: string;
  quantity: number;
  amount: number;
  createdAt: string;
  recipientName: string;
  phone: string;
  address: string;
  carrier: string | null;
  trackingNumber: string | null;
  isCod: boolean;
  fulfillmentType: string | null;
  fulfillmentStatus: string;
  canShip: boolean;
}

const CARRIERS = [
  "Giao Hàng Tiết Kiệm (GHTK)",
  "Viettel Post",
  "Giao Hàng Nhanh (GHN)",
  "Shopee Express (SPX)",
  "J&T Express",
  "Nhà xe / Giao trực tiếp",
];

const STATUS_FILTERS = [
  { value: "ALL", label: "All statuses" },
  { value: "PROCESSING", label: "Packing" },
  { value: "SHIPPED", label: "In transit" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "DELIVERY_FAILED", label: "Delivery failed" },
];

export default function CreatorOrdersClient({ orders }: { orders: CreatorOrderRow[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [active, setActive] = useState<CreatorOrderRow | null>(null);
  const [carrier, setCarrier] = useState(CARRIERS[0]);
  const [tracking, setTracking] = useState("");
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (status !== "ALL" && order.fulfillmentStatus !== status) return false;
      if (!query) return true;
      return (
        order.recipientName.toLowerCase().includes(query) ||
        order.phone.toLowerCase().includes(query) ||
        order.rewardTitle.toLowerCase().includes(query) ||
        order.id.toLowerCase().includes(query)
      );
    });
  }, [orders, search, status]);

  const stats = useMemo(
    () => ({
      total: orders.length,
      packing: orders.filter((order) => order.fulfillmentStatus === "PROCESSING").length,
      shipped: orders.filter((order) => order.fulfillmentStatus === "SHIPPED").length,
      delivered: orders.filter((order) => order.fulfillmentStatus === "DELIVERED").length,
    }),
    [orders],
  );

  const exportCsv = () => {
    const header = ["Order", "Campaign", "Reward", "Qty", "Recipient", "Phone", "Address", "Amount", "Carrier", "Tracking", "Status"];
    const lines = filtered.map((order) => [
      order.id,
      `"${order.campaignTitle.replace(/"/g, '""')}"`,
      `"${order.rewardTitle.replace(/"/g, '""')}"`,
      order.quantity,
      `"${order.recipientName.replace(/"/g, '""')}"`,
      order.phone,
      `"${order.address.replace(/"/g, '""')}"`,
      order.amount,
      order.carrier || "",
      order.trackingNumber || "",
      fulfillmentLabel(order.fulfillmentStatus),
    ]);
    const csv = "\uFEFF" + [header.join(","), ...lines.map((line) => line.join(","))].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    link.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  const openShip = (order: CreatorOrderRow) => {
    setActive(order);
    setCarrier(order.carrier || CARRIERS[0]);
    setTracking(order.trackingNumber || "");
  };

  const submitShip = async () => {
    if (!active) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/creator/orders/${active.id}/ship`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ carrier, trackingNumber: tracking }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not update the order.");
      toast.success(data.message || "Order marked as shipped.");
      setActive(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the order.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 px-4 pb-20 pt-28 sm:px-6">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/dashboard/creator" className="flex items-center gap-1 text-xs font-bold text-pgreen hover:underline">
            <ArrowLeft size={14} /> Back to dashboard
          </Link>
          <button
            type="button"
            onClick={exportCsv}
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Download size={14} /> Export packing CSV
          </button>
        </div>

        <div>
          <h1 className="font-display text-3xl font-black text-gray-900">Orders &amp; shipping</h1>
          <p className="mt-1 text-sm text-gray-500">
            Everything a backer bought from your campaigns. Hand an order to a carrier here; the 7-day escrow timer starts at
            that moment.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: "All orders", value: stats.total, icon: Package, tone: "text-slate-700 bg-white" },
            { label: "To pack", value: stats.packing, icon: Clock, tone: "text-amber-800 bg-amber-50" },
            { label: "In transit", value: stats.shipped, icon: Truck, tone: "text-blue-800 bg-blue-50" },
            { label: "Delivered", value: stats.delivered, icon: CheckCircle2, tone: "text-emerald-800 bg-emerald-50" },
          ].map((card) => (
            <div key={card.label} className={`rounded-2xl border border-gray-100 p-5 shadow-soft ${card.tone}`}>
              <p className="flex items-center gap-1.5 text-[0.6875rem] font-bold uppercase tracking-wide opacity-80">
                <card.icon size={14} /> {card.label}
              </p>
              <p className="mt-1 text-2xl font-black">{card.value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-soft">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by recipient, phone, reward or order id"
              className="w-full rounded-xl border border-gray-200 py-2 pl-10 pr-4 text-xs font-medium outline-none focus:border-pgreen"
            />
          </div>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 outline-none"
          >
            {STATUS_FILTERS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-gray-100 bg-slate-50/80 font-bold uppercase tracking-wider text-gray-400">
                <tr>
                  <th className="px-5 py-3.5">Order</th>
                  <th className="min-w-[190px] px-5 py-3.5">Reward</th>
                  <th className="px-5 py-3.5">Recipient</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Shipping</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-gray-400">
                      No order matches this filter yet.
                    </td>
                  </tr>
                ) : (
                  filtered.map((order) => (
                    <tr key={order.id} className="transition hover:bg-slate-50/50">
                      <td className="px-5 py-4">
                        <span className="font-mono font-bold text-slate-800">{order.id.slice(0, 10)}…</span>
                        <p className="mt-0.5 text-[0.625rem] text-gray-400">
                          {new Date(order.createdAt).toLocaleDateString("vi-VN")}
                        </p>
                        <p className="max-w-[160px] truncate text-[0.625rem] font-medium text-emerald-700">{order.campaignTitle}</p>
                      </td>
                      <td className="min-w-[190px] px-5 py-4">
                        <span className="block font-bold text-gray-900">{order.rewardTitle}</span>
                        <span className="text-[0.6875rem] text-gray-500">x{order.quantity}</span>
                      </td>
                      <td className="max-w-[240px] px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {order.recipientName} • <span className="font-mono text-gray-500">{order.phone}</span>
                        </p>
                        <p className="mt-0.5 truncate text-[0.6875rem] text-gray-500" title={order.address}>
                          {order.address}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 font-black text-slate-900">
                        {formatVND(order.amount)}
                        <span className="block text-[0.625rem] font-normal text-gray-400">
                          {order.isCod ? "Collect on delivery" : "Paid into escrow"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[0.625rem] font-bold ${
                            order.fulfillmentStatus === "DELIVERED"
                              ? "bg-emerald-50 text-emerald-700"
                              : order.fulfillmentStatus === "SHIPPED"
                                ? "bg-blue-50 text-blue-700"
                                : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {fulfillmentLabel(order.fulfillmentStatus)}
                        </span>
                        {order.trackingNumber ? (
                          <p className="mt-1 font-mono text-[0.625rem] font-semibold text-gray-600">
                            {order.carrier}: {order.trackingNumber}
                          </p>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        {order.canShip ? (
                          <button
                            type="button"
                            onClick={() => openShip(order)}
                            className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
                          >
                            Hand to carrier
                          </button>
                        ) : (
                          <Link href={`/don-hang/${order.id}`} className="text-xs font-semibold text-gray-400 hover:text-pgreen">
                            View
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      {active ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-3xl border border-gray-100 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Hand to carrier</h3>
                <p className="text-xs text-gray-500">
                  {active.recipientName} · {active.address}
                </p>
              </div>
              <button type="button" onClick={() => setActive(null)} className="text-sm font-bold text-gray-400 hover:text-gray-600">
                ✕
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-[0.6875rem] font-bold uppercase tracking-wide text-gray-500">Carrier</span>
              <select
                value={carrier}
                onChange={(event) => setCarrier(event.target.value)}
                className="w-full rounded-xl border border-gray-200 p-2.5 text-xs font-medium outline-none focus:border-pgreen"
              >
                {CARRIERS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[0.6875rem] font-bold uppercase tracking-wide text-gray-500">Tracking number</span>
              <input
                value={tracking}
                onChange={(event) => setTracking(event.target.value)}
                placeholder="e.g. GHTK123456"
                className="w-full rounded-xl border border-gray-200 p-2.5 font-mono text-xs outline-none focus:border-pgreen"
              />
            </label>

            <p className="rounded-xl bg-slate-50 p-3 text-[0.6875rem] text-slate-600">
              Only the carrier hand-off is recorded here. The order is marked delivered by the backer or by the escrow timer,
              and the money is released by the platform at that point.
            </p>

            <button
              type="button"
              disabled={busy || tracking.trim().length < 4}
              onClick={() => void submitShip()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-4 w-4" />}
              Mark as shipped
            </button>
          </div>
        </div>
      ) : null}
      </div>
    </div>
  );
}
