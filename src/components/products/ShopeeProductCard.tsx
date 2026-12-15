"use client";

import Link from "next/link";
import Image from "next/image";
import { ShoppingCart, Package, Share2, Pencil, Trash2, Star, MapPin } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { formatVND } from "@/lib/utils";
import { addItemToClientCart } from "@/lib/cart-client";
import { useI18n } from "@/i18n";

export interface ShopeeCardProduct {
  id: string;
  title: string;
  description?: string | null;
  minAmount: number | null;
  maxAmount?: number | null;
  stock?: number | null;
  productImages?: string[] | null;
  campaignTitle?: string | null;
  campaignId?: string | null;
  isPreorder?: boolean;
  deliveryDate?: string | Date | null;
  averageRating?: number | null;
  reviewCount?: number;
  soldCount?: number;
  /** City / location of the creator */
  location?: string | null;
  /** Props for owner mode */
  isOwnerMode?: boolean;
  onShare?: (e: React.MouseEvent, url: string) => void;
  onDelete?: (id: string, title: string) => void;
  onEditUrl?: string;
}

const PLACEHOLDER_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='800' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='1.2'%3E%3Cpath d='M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z'/%3E%3Cpolyline points='3.27 6.96 12 12.01 20.73 6.96'/%3E%3Cline x1='12' y1='22.08' x2='12' y2='12'/%3E%3C/svg%3E";

/**
 * Shopee-style product card:
 * - Square 1:1 image on top (placeholder when there is no image)
 * - Discount % badge at the top-right of the image
 * - Two-line name, bold price, and a struck-through original price below
 * - Round cart button at the bottom-right
 */
export default function ShopeeProductCard({
  product,
  size = "normal",
}: {
  product: ShopeeCardProduct;
  size?: "normal" | "compact";
}) {
  const images = Array.isArray(product.productImages) ? product.productImages : [];
  const cover = images.length > 0 ? images[0] : PLACEHOLDER_SVG;
  const discount =
    product.maxAmount &&
    product.minAmount &&
    product.maxAmount > product.minAmount
      ? Math.round(((product.maxAmount - product.minAmount) / product.maxAmount) * 100)
      : null;

  const [added, setAdded] = useState(false);
  const { t, locale } = useI18n();
  const dateLocale = locale === "en" ? "en-GB" : "vi-VN";

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItemToClientCart({
      id: product.id,
      title: product.title,
      image: images[0] || "",
      price: Number(product.minAmount) || 0,
      campaignId: product.campaignId || null,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
    toast.success(t("product.added", { title: product.title }), {
      action: {
        label: t("product.viewCart"),
        onClick: () => window.dispatchEvent(new CustomEvent("tutefund_cart_open")),
      },
    });
  };

  const imgH = size === "compact" ? "aspect-square" : "aspect-square";
  const nameLines = size === "compact" ? "line-clamp-2" : "line-clamp-2";

  return (
    <div className="group relative bg-white rounded-md border border-gray-200/80 overflow-hidden hover:border-pgreen/60 hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col">
      <Link href={`/products/${product.id}`} className="flex flex-col flex-1">
        {/* Square image + discount % badge */}
        <div className={`relative bg-gray-100 ${imgH} overflow-hidden`}>
          <img
            src={cover}
            alt={product.title}
            className="w-full h-full object-cover"
          />
          {discount !== null && discount > 0 && (
            <span className="absolute top-2 right-2 bg-pgreen text-white text-[0.6875rem] font-black px-1.5 py-0.5 rounded-sm shadow">
              -{discount}%
            </span>
          )}
          {product.isPreorder && (
            <span className="absolute bottom-2 left-2 bg-amber-500 text-white text-[0.625rem] font-bold px-1.5 py-0.5 rounded-sm shadow">
              {t("product.preorder")}
            </span>
          )}
          {images.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Package className="w-10 h-10 text-slate-300" />
            </div>
          )}
          {images.length > 1 && (
            <span className="absolute bottom-1.5 right-1.5 bg-black/60 text-white text-[0.625rem] font-bold px-1.5 py-0.5 rounded-full">
              +{images.length - 1}
            </span>
          )}
        </div>

        {/* Product details */}
        <div className="p-2.5 pb-3 flex flex-col flex-1">
          <h3 className={`font-medium text-gray-900 text-[0.8125rem] leading-snug ${nameLines} group-hover:text-pgreen transition`}>
            {product.title}
          </h3>
          {product.location || (product.isPreorder && product.deliveryDate) ? (
            <div className="mt-1 flex items-center gap-2 text-[0.6875rem] leading-tight">
              {product.location ? (
                <span className="flex min-w-0 items-center gap-1 text-gray-500">
                  <MapPin size={11} className="shrink-0 text-pgreen" />
                  <span className="truncate">{product.location}</span>
                </span>
              ) : (
                <span className="min-w-0" />
              )}
              {product.isPreorder && product.deliveryDate ? (
                <span className="ml-auto shrink-0 text-right text-[0.625rem] font-semibold text-amber-700">
                  {t("product.expected")} {new Date(product.deliveryDate).toLocaleDateString(dateLocale)}
                </span>
              ) : null}
            </div>
          ) : null}
          {/* Rating sits above the price so the floating cart button below never covers it. */}
          <div className="mt-auto pt-2">
            <div className="flex items-center gap-2 text-[0.625rem]">
              <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                <Star size={11} className="fill-amber-400 text-amber-400" />
                {product.reviewCount ? Number(product.averageRating || 0).toFixed(1) : t("product.new")}
              </span>
              <span className="text-gray-400">({product.reviewCount || 0})</span>
              <span className="text-gray-300">|</span>
              <span className="text-gray-500">{t("product.sold")} {product.soldCount || 0}</span>
            </div>
            {product.stock !== null && product.stock !== undefined && (
              <div className="text-[0.625rem] text-gray-400 mt-1">{t("product.stock")}: {product.stock}</div>
            )}
          </div>
          {/* pr-9 keeps the price clear of the cart button floating in the corner. */}
          <div className="mt-1.5 flex items-end pr-9">
            <div className="min-w-0">
              <div className="text-pgreen text-[0.9375rem] font-black leading-tight whitespace-nowrap truncate">
                {product.minAmount ? formatVND(product.minAmount) : t("product.contact")}
              </div>
              {discount !== null && discount > 0 && product.maxAmount && (
                <div className="text-[0.6875rem] text-gray-400 line-through leading-tight truncate">
                  {formatVND(product.maxAmount)}
                </div>
              )}
            </div>
          </div>
        </div>
      </Link>

      {/* Cart button: stays outside the link so a tap adds to the cart instead of opening the product. */}
      <button
        type="button"
        onClick={handleAddToCart}
        aria-label={t("product.addToCart")}
        title={t("product.addToCart")}
        className={`absolute bottom-2 right-2 w-8 h-8 rounded-full flex items-center justify-center shadow-md transition-all hover:scale-110 active:scale-95 ${
          added ? "scale-110" : ""
        }`}
        style={{
          backgroundColor: added
            ? "var(--app-dblue, #1F4E79)"
            : "var(--app-primary, #2563eb)",
          color: "var(--app-primary-foreground, #ffffff)",
        }}
      >
        <ShoppingCart size={15} />
      </button>

      {/* Owner actions (share/edit/delete) */}
      {product.isOwnerMode && (
        <div className="absolute top-2 left-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={async (e) => {
              e.preventDefault();
              e.stopPropagation();
              const url = `${typeof window !== "undefined" ? window.location.origin : ""}/products/${product.id}`;
              try {
                await navigator.clipboard.writeText(url);
                toast.success("Product link copied");
              } catch {
                toast.error("Could not copy the link");
              }
            }}
            className="w-7 h-7 rounded-full bg-white/95 backdrop-blur border border-gray-200 text-gray-600 hover:text-pgreen hover:border-pgreen flex items-center justify-center shadow-sm transition-colors"
            title="Copy product link"
          >
            <Share2 size={12} />
          </button>
          {product.onEditUrl && (
            <Link
              href={product.onEditUrl}
              onClick={(e) => e.stopPropagation()}
              className="w-7 h-7 rounded-full bg-white/95 backdrop-blur border border-gray-200 text-gray-600 hover:text-pgreen hover:border-pgreen flex items-center justify-center shadow-sm transition-colors"
              title="Edit product"
            >
              <Pencil size={12} />
            </Link>
          )}
          {product.onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                product.onDelete?.(product.id, product.title);
              }}
              className="w-7 h-7 rounded-full bg-white/95 backdrop-blur border border-gray-200 text-gray-600 hover:text-red-600 hover:border-red-300 flex items-center justify-center shadow-sm transition-colors"
              title="Delete product"
            >
              <Trash2 size={12} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
