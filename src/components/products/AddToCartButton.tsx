"use client";

import { ShoppingCart, MessageCircle, Check } from "lucide-react";
import { useCart } from "@/components/products/CartProvider";
import { StartChatButton } from "@/components/chat/StartChatButton";
import { useState } from "react";

interface AddToCartButtonProps {
  rewardId: string;
  title: string;
  image: string;
  price: number;
  /** Remaining stock; null/0/undefined means sold out and shows the chat button */
  stock: number | null | undefined;
  contactUserId: string;
  ownerName: string;
  campaignId?: string | null;
  isPreorder?: boolean;
  deliveryDate?: string | null;
  /** Original price, shown struck through when there is a promotion */
  originalPrice?: number;
  className?: string;
  compact?: boolean;
}

/**
 * Primary product action:
 * - In stock (stock > 0) → add to cart
 * - Sold out → message the creator
 */
export function AddToCartButton({
  rewardId,
  title,
  image,
  price,
  stock,
  contactUserId,
  ownerName,
  campaignId,
  isPreorder = false,
  deliveryDate,
  originalPrice,
  className = "",
  compact = false,
}: AddToCartButtonProps) {
  const { addItem, items } = useCart();
  const [added, setAdded] = useState(false);
  const hasStock = isPreorder
    ? (stock === null || stock === undefined || stock > 0)
    : !!stock && stock > 0;

  if (!hasStock) {
    return (
      <StartChatButton
        campaignOwnerId={contactUserId || rewardId}
        campaignOwnerName={ownerName}
        campaignId={campaignId || undefined}
        rewardId={rewardId}
        rewardTitle={title}
        rewardImage={image || undefined}
        rewardPrice={`${price.toLocaleString("vi-VN")}₫`}
        rewardOriginalPrice={
          originalPrice ? `${originalPrice.toLocaleString("vi-VN")}₫` : undefined
        }
        rewardIsPreorder={isPreorder}
        rewardDeliveryDate={deliveryDate}
        className={`flex-1 ${className}`}
      />
    );
  }

  const handleAdd = () => {
    addItem({
      id: rewardId,
      title,
      image,
      price,
      campaignId: campaignId || null,
      isPreorder,
      deliveryDate: deliveryDate || null,
      sellerId: contactUserId || null,
      sellerName: ownerName || null,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const inCart = items.some((i) => i.id === rewardId);

  const cartLabel = added ? "Added to cart" : inCart ? "Product is already in your cart" : "Add to cart";

  return (
    <button
      type="button"
      onClick={handleAdd}
      aria-label={cartLabel}
      title={cartLabel}
      className={`${compact ? "h-12 w-12 flex-none rounded-2xl border border-[var(--app-btn-outline-border,var(--border))] bg-[var(--app-btn-outline-bg,var(--surface))] px-0 py-0 text-pgreen hover:bg-[var(--app-btn-outline-hover-bg)]" : "flex-1 rounded-xl btn-flat"} inline-flex items-center justify-center gap-2 font-bold transition-colors shadow-sm ${added ? (compact ? "bg-emerald-50" : "brightness-95") : ""} ${className}`}
    >
      {added ? <Check size={17} /> : <ShoppingCart size={17} />}
      {!compact && (added ? "Added to cart" : inCart ? "Add to cart" : "Add to cart")}
    </button>
  );
}
