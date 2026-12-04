"use client";

import { useState } from "react";
import { Check, ShoppingCart } from "lucide-react";
import { useCart } from "@/components/products/CartProvider";
import { useOwnerView } from "@/components/owner/OwnerViewContext";

interface QuickAddToCartButtonProps {
  rewardId: string;
  title: string;
  image?: string;
  price: number;
  campaignId?: string | null;
  isPreorder?: boolean;
  deliveryDate?: string | Date | null;
  className?: string;
}

export default function QuickAddToCartButton({
  rewardId,
  title,
  image = "",
  price,
  campaignId,
  isPreorder = false,
  deliveryDate,
  className = "",
}: QuickAddToCartButtonProps) {
  const { addItem, items } = useCart();
  const [added, setAdded] = useState(false);
  const { showOwnerUi } = useOwnerView();
  const inCart = items.some((item) => item.id === rewardId);
  if (showOwnerUi) return null;

  const handleAdd = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const normalizedDeliveryDate = deliveryDate ? new Date(deliveryDate).toISOString() : null;
    addItem({
      id: rewardId,
      title,
      image,
      price,
      campaignId: campaignId || null,
      isPreorder,
      deliveryDate: normalizedDeliveryDate,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  return (
    <button
      type="button"
      onClick={handleAdd}
      data-analytics-cta="add_to_cart"
      data-analytics-label="Add to cart"
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border !p-0 shadow-sm transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-pgreen focus-visible:ring-offset-2 active:scale-95 ${
        added
          ? "border-pgreen bg-[var(--app-badge-brand-bg)] text-[var(--app-badge-brand-text)]"
          : "btn-outline hover:-translate-y-0.5 hover:shadow-md"
      } ${className}`}
      aria-label={added ? `Added ${title} to cart` : `Add ${title} to cart`}
      title={added ? "Added to cart" : inCart ? "Add another product" : "Add to cart"}
    >
      {added ? <Check className="h-5 w-5 shrink-0" /> : <ShoppingCart className="h-5 w-5 shrink-0" />}
    </button>
  );
}
