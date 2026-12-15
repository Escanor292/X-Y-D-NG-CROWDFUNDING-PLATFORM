"use client";

import Link from "next/link";
import Image from "next/image";
import { Package } from "lucide-react";
import { formatVND } from "@/lib/utils";
import QuickAddToCartButton from "@/components/products/QuickAddToCartButton";

export interface ProductCardData {
  id: string;
  title: string;
  /** Selling price (number, or a VND-formatted string) */
  price: number | string;
  /** Product image URL (absolute or relative) */
  image?: string;
  /** Original price, struck through when there is a promotion */
  originalPrice?: number | string;
  campaignId?: string | null;
  isPreorder?: boolean;
  deliveryDate?: string | null;
}

const MARKER_START = "__TUTEFUND_PRODUCT_V1__";
const MARKER_END = "__END_PRODUCT_V1__";

export function encodeProductMarker(data: ProductCardData): string {
  return `${MARKER_START}${encodeURIComponent(JSON.stringify(data))}${MARKER_END}`;
}

/** Parse text into plain-text segments and product cards */
export function parseProductSegments(text: string) {
  const segments: Array<
    | { type: "text"; content: string }
    | { type: "product"; data: ProductCardData }
  > = [];
  const pattern = new RegExp(
    "__TUTEFUND_PRODUCT_V1__([\\s\\S]*?)__END_PRODUCT_V1__",
    "g"
  );
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", content: text.slice(lastIndex, match.index) });
    }
    try {
      const data = JSON.parse(decodeURIComponent(match[1])) as ProductCardData;
      segments.push({ type: "product", data });
    } catch {
      segments.push({ type: "text", content: match[0] });
    }
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push({ type: "text", content: text.slice(lastIndex) });
  }
  return segments;
}

export function ProductMessageCard({ data, className = "" }: { data: ProductCardData; className?: string }) {
  const priceNum = typeof data.price === "string" ? parseFloat(data.price.replace(/\./g, "").replace(/[^0-9]/g, "")) : data.price;
  const originalNum = data.originalPrice
    ? typeof data.originalPrice === "string"
      ? parseFloat(data.originalPrice.replace(/\./g, "").replace(/[^0-9]/g, ""))
      : data.originalPrice
    : null;

  return (
    <div className={`relative min-w-[240px] max-w-[300px] ${className}`}>
      <Link
        href={`/products/${data.id}`}
        className="flex gap-3 items-center rounded-xl border border-gray-100 bg-white/95 hover:bg-gray-50 transition overflow-hidden shadow-sm pr-11"
      >
        <div className="shrink-0 w-16 h-16 bg-gray-100 relative overflow-hidden">
        {data.image ? (
          <Image
            src={data.image}
            alt={data.title}
            fill
            className="object-cover"
            unoptimized={data.image.startsWith("http")}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300">
            <Package size={22} />
          </div>
        )}
        </div>
        <div className="flex-1 min-w-0 py-2 pr-1">
          <p className="text-[0.8125rem] font-semibold text-gray-900 line-clamp-2 leading-snug">
            {data.title}
          </p>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-[0.8125rem] font-extrabold text-pgreen">
              {typeof data.price === "number" ? formatVND(data.price) : data.price}
            </span>
            {originalNum && originalNum > (priceNum || 0) && (
              <>
                <span className="text-[0.6875rem] text-gray-400 line-through">
                  {formatVND(originalNum)}
                </span>
                <span className="text-[0.625rem] font-bold text-white bg-red-500 px-1 rounded">
                  -{Math.round(((originalNum - (priceNum || 0)) / originalNum) * 100)}%
                </span>
              </>
            )}
          </div>
          {data.isPreorder && <span className="block text-[0.625rem] font-semibold text-amber-700">Pre-order{data.deliveryDate ? ` · ships ${new Date(data.deliveryDate).toLocaleDateString("vi-VN")}` : ""}</span>}
          <span className="text-[0.625rem] text-pgreen font-medium underline">
            View product ›
          </span>
        </div>
      </Link>
      <QuickAddToCartButton
        rewardId={data.id}
        title={data.title}
        image={data.image || ""}
        price={priceNum || 0}
        campaignId={data.campaignId}
        isPreorder={data.isPreorder}
        deliveryDate={data.deliveryDate}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg"
      />
    </div>
  );
}
