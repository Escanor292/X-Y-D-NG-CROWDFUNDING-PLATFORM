"use client";

import { Printer, X, Package, ShieldCheck } from "lucide-react";
import { vnd } from "@/lib/odoo/money";
import { useBrandName } from "@/i18n";

interface ShippingLabelProps {
  isOpen: boolean;
  onClose: () => void;
  orderCode: string;
  recipientName: string;
  recipientPhone?: string;
  recipientAddress?: string;
  itemName: string;
  itemQty?: number;
  codAmount?: number;
  isPaid?: boolean;
  courierName?: string;
}

export function ShippingLabelModal({
  isOpen,
  onClose,
  orderCode,
  recipientName,
  recipientPhone = "09xx xxx xxx",
  recipientAddress = "No detailed address (counter pickup or awaiting an update)",
  itemName,
  itemQty = 1,
  codAmount = 0,
  isPaid = true,
  courierName = "GHTK (ECONOMY DELIVERY) / VIETTEL POST",
}: ShippingLabelProps) {
  const brandName = useBrandName();
  const upperBrand = brandName.toLocaleUpperCase("vi-VN");
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 print:p-0 print:bg-white"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl relative flex flex-col max-h-[95vh] print:max-h-none print:shadow-none print:w-full print:max-w-none print:p-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Controls */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-200 print:hidden">
          <span className="text-xs font-bold text-gray-700">
            Preview the packing slip & A6 waybill (100x150mm)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pgreen hover:brightness-95 text-white text-xs font-bold shadow transition"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print A6 sticker (Print)</span>
            </button>
            <button
              onClick={onClose}
              className="h-7 w-7 rounded-full text-gray-400 hover:bg-gray-100 flex items-center justify-center font-bold"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* The Printable A6 Waybill */}
        <div className="border-2 border-black rounded-lg p-3 text-xs text-black font-sans space-y-2 mt-3 print:m-0 print:border-2 print:border-black">
          {/* Header Bar */}
          <div className="flex items-center justify-between border-b-2 border-black pb-2">
            <div>
              <div className="text-base font-black tracking-tight uppercase">{upperBrand} LOGISTICS</div>
              <div className="text-[0.625rem] text-gray-600 font-medium">{courierName}</div>
            </div>
            <div className="text-right">
              <span className="inline-block px-2 py-0.5 border border-black font-mono font-bold text-xs uppercase">
                STANDARD (STD)
              </span>
            </div>
          </div>

          {/* Barcode & Tracking Number */}
          <div className="text-center py-1 border-b border-black">
            {/* Simulated Clean Barcode SVG */}
            <svg className="mx-auto h-12 w-64" viewBox="0 0 256 48">
              <rect x="0" y="0" width="256" height="48" fill="white" />
              {/* Barcode stripes */}
              {[4, 10, 14, 22, 28, 34, 42, 46, 52, 60, 68, 72, 80, 86, 94, 100, 108, 114, 122, 130, 138, 144, 152, 158, 166, 172, 180, 188, 194, 202, 208, 216, 222, 230, 238, 244].map(
                (x, i) => (
                  <rect
                    key={i}
                    x={x}
                    y="4"
                    width={i % 3 === 0 ? "4" : i % 2 === 0 ? "3" : "2"}
                    height="38"
                    fill="black"
                  />
                )
              )}
            </svg>
            <div className="font-mono text-xs font-bold tracking-widest mt-0.5">
              *{orderCode}*
            </div>
          </div>

          {/* Sender & Recipient Box */}
          <div className="grid grid-cols-2 gap-2 border-b border-black pb-2 text-[0.6875rem]">
            <div className="border-r border-black pr-2 space-y-0.5">
              <span className="font-bold uppercase text-[0.625rem] text-gray-700 block">From (Sender):</span>
              <div className="font-bold">{upperBrand} (CENTRAL WAREHOUSE)</div>
              <div>12 Nguyễn Văn Thủ, Da Kao, District 1, Ho Chi Minh City</div>
              <div>Hotline: 0908 123 456</div>
            </div>

            <div className="pl-1 space-y-0.5">
              <span className="font-bold uppercase text-[0.625rem] text-gray-700 block">To (Recipient):</span>
              <div className="font-bold text-sm">{recipientName}</div>
              <div className="font-semibold">{recipientPhone}</div>
              <div className="text-[0.6875rem] leading-tight">{recipientAddress}</div>
            </div>
          </div>

          {/* Content Checklist (Pick & Pack) */}
          <div className="border-b border-black pb-2 text-[0.6875rem] space-y-1">
            <div className="flex items-center justify-between font-bold text-[0.625rem] uppercase text-gray-700">
              <span>Goods contents (count check):</span>
              <span>Qty: {itemQty}</span>
            </div>
            <div className="p-1.5 bg-gray-50 rounded border border-gray-200 font-medium">
              • {itemName} (x{itemQty})
            </div>
          </div>

          {/* Payment & COD Box */}
          <div className="grid grid-cols-2 gap-2 pt-1 items-center">
            <div className="space-y-0.5">
              <span className="text-[0.625rem] uppercase font-bold text-gray-700 block">Collect from recipient (COD):</span>
              {isPaid || codAmount === 0 ? (
                <div className="font-black text-xs text-black border-2 border-black inline-block px-1.5 py-0.5">
                  NO COLLECTION (ALREADY PAID)
                </div>
              ) : (
                <div className="font-black text-base text-black">
                  {vnd(codAmount)}
                </div>
              )}
            </div>

            <div className="text-right space-y-0.5">
              <div className="text-[0.5625rem] text-gray-600">Recipient signature</div>
              <div className="h-10 border border-dashed border-gray-400 rounded"></div>
              <div className="text-[0.5rem] text-gray-500">(Confirm the goods are intact)</div>
            </div>
          </div>

          {/* Instructions note */}
          <div className="text-[0.5625rem] text-gray-600 border-t border-black pt-1 flex justify-between">
            <span>Instructions: Allow viewing, not trying</span>
            <span>Printed: {new Date().toLocaleDateString("vi-VN")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

