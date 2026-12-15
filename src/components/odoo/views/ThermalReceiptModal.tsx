"use client";

import { Printer, X } from "lucide-react";
import { useI18n } from "@/i18n";
import { vnd, vietqrImage } from "@/lib/odoo/money";

interface ReceiptItem {
  name: string;
  price: number;
  qty: number;
}

interface ThermalReceiptProps {
  isOpen: boolean;
  onClose: () => void;
  orderCode: string;
  items: ReceiptItem[];
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  tenderAmount: number;
  changeDue: number;
  payMethod: "cash" | "qr";
  customerName: string;
  cashierName?: string;
  createdAt?: string;
}

export function ThermalReceiptModal({
  isOpen,
  onClose,
  orderCode,
  items,
  subtotal,
  discountAmount,
  totalAmount,
  tenderAmount,
  changeDue,
  payMethod,
  customerName,
  cashierName = "Admin cashier",
  createdAt = new Date().toLocaleString("vi-VN"),
}: ThermalReceiptProps) {
  const { t } = useI18n();
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const qrUrl = vietqrImage(
    "Vietcombank",
    "0000000001",
    totalAmount,
    orderCode.slice(0, 20),
    "HO KINH DOANH TU TE"
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 print:p-0 print:bg-white"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl relative flex flex-col max-h-[95vh] print:max-h-none print:shadow-none print:w-full print:max-w-none print:p-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Controls (Hidden when printing) */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-200 print:hidden">
          <span className="text-xs font-bold text-gray-700">Preview K80 thermal receipt</span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pgreen hover:brightness-95 text-white text-xs font-bold shadow transition"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print invoice (Print)</span>
            </button>
            <button
              onClick={onClose}
              className="h-7 w-7 rounded-full text-gray-400 hover:bg-gray-100 flex items-center justify-center font-bold"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* The Printable 80mm Bill Container */}
        <div className="overflow-y-auto pt-3 font-mono text-[0.6875rem] text-gray-800 leading-tight space-y-2.5 print:overflow-visible">
          {/* Header */}
          <div className="text-center space-y-1">
            <div className="text-sm font-black uppercase tracking-wider text-black">
              {t("brand.name").toLocaleUpperCase("vi-VN")} — GIFT SHOP
            </div>
            <div className="text-[0.625rem] text-gray-600">
              12 Nguyễn Văn Thủ, Đa Kao, District 1, Ho Chi Minh City
            </div>
            <div className="text-[0.625rem] text-gray-600">
              Hotline: 0908 123 456 • Tax ID: 0318452201
            </div>
            <div className="text-xs font-bold pt-1.5 uppercase tracking-wide">
              PAYMENT SLIP (RETAIL RECEIPT)
            </div>
          </div>

          {/* Meta Info */}
          <div className="border-t border-b border-dashed border-gray-400 py-1.5 space-y-0.5 text-[0.625rem]">
            <div className="flex justify-between">
              <span>Order:</span>
              <span className="font-bold">{orderCode}</span>
            </div>
            <div className="flex justify-between">
              <span>Time:</span>
              <span>{createdAt}</span>
            </div>
            <div className="flex justify-between">
              <span>Customer:</span>
              <span className="font-semibold">{customerName}</span>
            </div>
            <div className="flex justify-between">
              <span>Cashier:</span>
              <span>{cashierName}</span>
            </div>
          </div>

          {/* Line Items Table */}
          <table className="w-full text-left text-[0.625rem]">
            <thead>
              <tr className="border-b border-gray-300">
                <th className="py-1">Item</th>
                <th className="py-1 text-center">Qty</th>
                <th className="py-1 text-right">Price</th>
                <th className="py-1 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dashed divide-gray-200">
              {items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-1 pr-1 font-sans">{item.name}</td>
                  <td className="py-1 text-center font-bold">{item.qty}</td>
                  <td className="py-1 text-right">{vnd(item.price)}</td>
                  <td className="py-1 text-right font-bold">{vnd(item.price * item.qty)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals Calculation */}
          <div className="border-t border-dashed border-gray-400 pt-2 space-y-1 text-[0.6875rem]">
            <div className="flex justify-between">
              <span>Goods total:</span>
              <span>{vnd(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Promo discount:</span>
                <span>−{vnd(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-xs pt-1 border-t border-gray-300 text-black">
              <span>TOTAL:</span>
              <span className="text-sm font-black">{vnd(totalAmount)}</span>
            </div>

            {payMethod === "cash" ? (
              <>
                <div className="flex justify-between text-[0.625rem] pt-1">
                  <span>Cash tendered:</span>
                  <span>{vnd(tenderAmount)}</span>
                </div>
                <div className="flex justify-between font-bold text-[0.6875rem]">
                  <span>Change:</span>
                  <span>{vnd(changeDue)}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-[0.625rem] font-semibold text-emerald-700">
                <span>Type:</span>
                <span>VIETQR TRANSFER</span>
              </div>
            )}
          </div>

          {/* VietQR Code at bottom of receipt for verification / instant transfer */}
          <div className="border-t border-dashed border-gray-400 pt-2 flex flex-col items-center text-center space-y-1">
            <img
              src={qrUrl}
              alt="VietQR Bill"
              className="h-28 w-28 object-contain rounded border border-gray-200"
            />
            <div className="text-[0.5625rem] text-gray-500">
              Scan the VietQR code to check the document and pay
            </div>
          </div>

          {/* Footer note */}
          <div className="text-center text-[0.625rem] text-gray-600 pt-1 border-t border-dashed border-gray-400">
            <div>Thank you & see you again!</div>
            <div className="text-[0.5625rem] text-gray-400 mt-0.5">https://fund.fitlhu.com</div>
          </div>
        </div>
      </div>
    </div>
  );
}

