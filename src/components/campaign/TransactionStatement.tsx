"use client";

import { formatVND, formatDate } from "@/lib/utils";
import { Download, FileText, Calendar, DollarSign, RotateCcw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Pledge {
  id: string;
  amount: number;
  totalAmount: number;
  depositAmount: number;
  chargeAmount: number;
  orderTotalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  accountingAmount: number;
  refundAmount: number;
  cancellationFeeAmount: number;
  isCashOnDelivery: boolean;
  displayName: string | null;
  isAnonymous: boolean;
  createdAt: Date;
  transactionId: string | null;
  paymentProvider: string;
  status: string;
  refundStatus: string;
  fulfillmentStatus: string;
  accountingReversedAt: Date | null;
  reversalReason: string | null;
  rewardTitle: string | null;
  user: { name: string | null } | null;
}

interface Campaign {
  id: string;
  title: string;
  campaignCode: string;
  currentAmount: number;
  goalAmount: number;
  closedAmount: number | null;
  closedAt: Date | null;
}

interface TransactionStatementProps {
  campaign: Campaign;
  pledges: Pledge[];
}

function labelFromMap(value: string | null | undefined, map: Record<string, string>) {
  if (!value) return "—";
  const mapped = map[value.toUpperCase()];
  if (mapped) return mapped;
  return /^[A-Z0-9_]+$/.test(value) ? "Processing" : value;
}

function paymentMethodLabel(provider: string | null | undefined) {
  const value = (provider || "").toUpperCase();
  if (value === "COD") return "Collect on receipt";
  if (!value) return "Unknown";
  return "Bank transfer";
}

function pledgeStatusLabel(status: string | null | undefined) {
  return labelFromMap(status, {
    SUCCESS: "Success",
    REFUNDED: "Refunded",
    PENDING: "Awaiting payment",
    FAILED: "Unsuccessful",
    CANCELLED: "Canceled",
    CANCELED: "Canceled",
  });
}

function fulfillmentLabel(status: string | null | undefined) {
  return labelFromMap(status, {
    PENDING: "Pending",
    PROCESSING: "Processing",
    SHIPPED: "Out for delivery",
    DELIVERED: "Delivered",
    COMPLETED: "Finish",
    CANCELLED: "Canceled",
    CANCELED: "Canceled",
    REFUNDED: "Refunded",
    FAILED: "Unsuccessful",
    NONE: "Not applicable",
  });
}

export default function TransactionStatement({ campaign, pledges }: TransactionStatementProps) {
  const gross = pledges.filter((p) => p.status === "SUCCESS" || p.status === "REFUNDED").reduce((sum, p) => sum + Number(p.amount), 0);
  const actual = pledges.filter((p) => (p.status === "SUCCESS" || p.status === "REFUNDED") && Number(p.accountingAmount) > 0).reduce((sum, p) => sum + Number(p.accountingAmount), 0);
  const reversed = Math.max(0, gross - actual);
  const closedTotal = campaign.closedAmount ?? gross;
  const activeCount = pledges.filter((p) => p.status === "SUCCESS" && !p.accountingReversedAt).length;

  const download = (filename: string, blob: Blob) => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const statementRows = () => [
    ["No.", "Supporter name", "Product/reward", "Original amount", "Amount still counted", "Paid", "Refunded", "Fee/deposit retained", "Total orders", "Status", "Reversal reason", "Time", "Transaction code", "Method"],
    ...pledges.map((pledge, index) => [
      index + 1,
      pledge.isAnonymous ? "Anonymous" : (pledge.user?.name || pledge.displayName || "Supporter"),
      pledge.rewardTitle || "No-reward support",
      Number(pledge.amount),
      Number(pledge.accountingAmount),
      Number(pledge.paidAmount),
      Number(pledge.refundAmount),
      Number(pledge.cancellationFeeAmount),
      Number(pledge.orderTotalAmount || pledge.totalAmount),
      pledgeStatusLabel(pledge.status),
      pledge.reversalReason || "",
      new Date(pledge.createdAt).toLocaleString("vi-VN"),
      pledge.transactionId || "No code yet",
      paymentMethodLabel(pledge.paymentProvider),
    ]),
  ];

  const handleExport = () => {
    const rows = statementRows().map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","));
    download(`sao-ke-${campaign.campaignCode}-${Date.now()}.csv`, new Blob(["\uFEFF" + rows.join("\n")], { type: "text/csv;charset=utf-8;" }));
  };

  const handleExportExcel = () => {
    const xml = (value: unknown) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const rows = statementRows().map((row) => `<Row>${row.map((value, index) => {
      const numeric = index > 2 && index < 9 && typeof value === "number";
      return `<Cell><Data ss:Type="${numeric ? "Number" : "String"}">${xml(value)}</Data></Cell>`;
    }).join("")}</Row>`).join("");
    const workbook = `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Sao ke"><Table>${rows}</Table></Worksheet></Workbook>`;
    download(`sao-ke-${campaign.campaignCode}-${Date.now()}.xls`, new Blob([workbook], { type: "application/vnd.ms-excel;charset=utf-8;" }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-black text-gray-900 flex items-center gap-2"><FileText size={24} className="text-pgreen" /> Transaction report</h2>
        <div className="flex gap-2 print:hidden"><Button onClick={handleExport} variant="outline" size="sm"><Download size={16} className="mr-2" /> Export CSV</Button><Button onClick={handleExportExcel} variant="outline" size="sm"><Download size={16} className="mr-2" /> Export Excel</Button><Button onClick={() => window.print()} variant="outline" size="sm"><FileText size={16} className="mr-2" /> Print report</Button></div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-soft p-6 md:p-8 space-y-8">
        <div className="text-center border-b border-gray-200 pb-6"><h1 className="text-3xl font-black text-gray-900 mb-2">CAMPAIGN RECONCILIATION REPORT</h1><p className="text-sm text-gray-500 font-medium">Actual total is recalculated from transactions that were not reversed</p></div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-cream/60 rounded-xl p-5 border border-pgreen/10">
          <div><div className="text-xs text-pgreen font-bold uppercase mb-1">Campaign</div><div className="text-base font-black text-gray-900">{campaign.title}</div></div>
          <div><div className="text-xs text-pgreen font-bold uppercase mb-1">Campaign code</div><div className="text-base font-mono font-bold text-gray-900">{campaign.campaignCode}</div></div>
          <div><div className="text-xs text-pgreen font-bold uppercase mb-1">Goal</div><div className="text-base font-bold text-gray-900">{formatVND(campaign.goalAmount)}</div></div>
          <div><div className="text-xs text-pgreen font-bold uppercase mb-1">Campaign close</div><div className="text-base font-bold text-gray-900">{campaign.closedAt ? formatDate(new Date(campaign.closedAt)) : "Not closed"}</div></div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4"><div className="flex items-center gap-2 mb-2"><DollarSign size={16} className="text-blue-600" /><div className="text-xs text-blue-700 font-bold uppercase">Total at close</div></div><div className="text-2xl font-black text-gray-900">{formatVND(closedTotal)}</div></div>
          <div className="rounded-xl border border-green-100 bg-green-50 p-4"><div className="flex items-center gap-2 mb-2"><DollarSign size={16} className="text-green-600" /><div className="text-xs text-green-700 font-bold uppercase">Actual total</div></div><div className="text-2xl font-black text-green-700">{formatVND(actual)}</div></div>
          <div className="rounded-xl border border-red-100 bg-red-50 p-4"><div className="flex items-center gap-2 mb-2"><RotateCcw size={16} className="text-red-600" /><div className="text-xs text-red-700 font-bold uppercase">Reversed / deducted</div></div><div className="text-2xl font-black text-red-700">{formatVND(reversed)}</div></div>
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4"><div className="flex items-center gap-2 mb-2"><Calendar size={16} className="text-gray-600" /><div className="text-xs text-gray-600 font-bold uppercase">Valid transaction</div></div><div className="text-2xl font-black text-gray-900">{activeCount}</div></div>
        </div>

        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b-2 border-gray-200"><th className="text-left py-3 px-2 font-black text-gray-700 uppercase text-xs">No.</th><th className="text-left py-3 px-4 font-black text-gray-700 uppercase text-xs">Supporter</th><th className="text-left py-3 px-4 font-black text-gray-700 uppercase text-xs">Products</th><th className="text-right py-3 px-4 font-black text-gray-700 uppercase text-xs">Amount</th><th className="text-left py-3 px-4 font-black text-gray-700 uppercase text-xs">Status</th><th className="text-left py-3 px-4 font-black text-gray-700 uppercase text-xs">Time</th><th className="text-left py-3 px-2 font-black text-gray-700 uppercase text-xs">Method</th></tr></thead>
          <tbody>{pledges.map((pledge, index) => { const reversedRow = Boolean(pledge.accountingReversedAt) || pledge.status === "REFUNDED" || Boolean(pledge.reversalReason); return <tr key={pledge.id} className={`border-b ${reversedRow ? "border-red-100 bg-red-50/70 text-red-800" : "border-gray-100 hover:bg-gray-50"}`}><td className="py-3 px-2 font-medium">{index + 1}</td><td className="py-3 px-4 font-semibold">{pledge.isAnonymous ? <span className="italic">Anonymous</span> : (pledge.user?.name || pledge.displayName || "Supporter")}{reversedRow && <div className="text-xs font-bold text-red-700 mt-1">Transaction excluded from the actual total</div>}</td><td className="py-3 px-4">{pledge.rewardTitle || "No-reward support"}</td><td className={`py-3 px-4 text-right font-bold ${reversedRow ? "text-red-700" : "text-green-700"}`}><div className={reversedRow ? "line-through" : ""}>{formatVND(pledge.amount)}</div>{reversedRow && Number(pledge.accountingAmount) > 0 && <div className="mt-1 text-xs font-semibold text-red-700">Still counted: {formatVND(pledge.accountingAmount)}</div>}</td><td className="py-3 px-4"><span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold ${reversedRow ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>{reversedRow && <AlertTriangle size={12} />}{reversedRow ? (pledge.reversalReason || "Reversed") : fulfillmentLabel(pledge.fulfillmentStatus)}</span></td><td className="py-3 px-4 text-xs font-mono"><div>{formatDate(new Date(pledge.createdAt))}</div><div className="mt-1 text-[0.6875rem] text-gray-500">Paid: {formatVND(pledge.paidAmount)} · Refunded: {formatVND(pledge.refundAmount)}</div></td><td className="py-3 px-2"><span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-bold">{paymentMethodLabel(pledge.paymentProvider)}</span></td></tr>; })}</tbody>
          <tfoot><tr className="border-t-2 border-gray-300 bg-gray-50"><td colSpan={3} className="py-4 px-4 font-black text-gray-900 uppercase text-sm">Current actual total</td><td className="py-4 px-4 text-right font-black text-green-700 text-lg">{formatVND(actual)}</td><td colSpan={3} className="py-4 px-4 text-gray-500 text-xs font-medium">{activeCount} valid transactions · {formatVND(reversed)} reversed</td></tr></tfoot>
        </table></div>
        <div className="text-center text-xs text-gray-400 pt-6 border-t border-gray-200"><p>The report counts recorded pledges and does not delete old transactions.</p><p className="mt-1">Red rows are canceled transactions, failed deliveries, or returns.</p></div>
      </div>
    </div>
  );
}
