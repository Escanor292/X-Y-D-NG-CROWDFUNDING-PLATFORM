/**
 * ProductBoxRenderer
 * Client-side hydration for product boxes inside blog content.
 * Finds all [data-slot="product-box"] elements, decodes their payload,
 * and renders interactive product cards.
 */

"use client";

import { useEffect, useCallback } from "react";
import { addItemToClientCart } from "@/lib/cart-client";

interface ProductPayload {
  rewardId: string | null;
  title: string;
  price: string;
  imageUrl: string | null;
  linkUrl: string | null;
  campaignId?: string | null;
  isPreorder?: boolean;
  deliveryDate?: string | null;
}

function formatVND(value: number | string): string {
  const num = Number(value);
  if (!num) return "0";
  return Math.round(num).toLocaleString("vi-VN");
}

function escapeHtml(value: string | null | undefined): string {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function safeHref(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value.startsWith("/") || /^https?:\/\//i.test(value)) return value;
  return null;
}

function readPayload(slot: HTMLDivElement): ProductPayload | null {
  const raw = slot.getAttribute("data-payload");
  if (raw) {
    try {
      return JSON.parse(decodeURIComponent(raw));
    } catch {
      // fall through to attributes
    }
  }
  const title = slot.getAttribute("data-title") || "";
  if (!title) return null;
  return {
    rewardId: slot.getAttribute("data-reward-id"),
    title,
    price: slot.getAttribute("data-price") || "",
    imageUrl: slot.getAttribute("data-image-url"),
    linkUrl: slot.getAttribute("data-link-url"),
    campaignId: slot.getAttribute("data-campaign-id"),
    isPreorder: slot.getAttribute("data-is-preorder") === "true",
    deliveryDate: slot.getAttribute("data-delivery-date"),
  };
}

export function ProductBoxRenderer() {
  const renderBoxes = useCallback(() => {
    const slots = document.querySelectorAll<HTMLDivElement>('[data-slot="product-box"], [data-type="product-box"]');
    slots.forEach((slot) => {
      if (slot.hasAttribute("data-rendered")) return;

      const payload = readPayload(slot);
      if (!payload || !payload.title) return;

      const href = safeHref(payload.linkUrl) || (payload.rewardId ? `/products/${encodeURIComponent(payload.rewardId)}` : null);
      const hasPlatformProduct = Boolean(payload.rewardId);
      const title = escapeHtml(payload.title);
      const imageUrl = escapeHtml(payload.imageUrl);
      const safeImageUrl = payload.imageUrl && safeHref(payload.imageUrl) ? imageUrl : "";
      const price = escapeHtml(formatVND(payload.price));

      const card = document.createElement("div");
      card.className = "my-5 rounded-xl border border-gray-200 bg-white shadow-sm hover:shadow-md transition-shadow p-4";
      card.innerHTML = `
        <div class="flex items-center gap-4">
          <a href="${escapeHtml(href || "#")}" ${href ? 'class="flex min-w-0 flex-1 items-center gap-4"' : 'class="flex min-w-0 flex-1 items-center gap-4 pointer-events-none"'}>
            ${safeImageUrl
              ? `<img src="${safeImageUrl}" alt="${title}" class="w-24 h-24 object-cover rounded-lg border border-gray-100 flex-shrink-0" loading="lazy" />`
              : `<div class="w-24 h-24 rounded-lg bg-gray-100 border border-dashed border-gray-300 flex items-center justify-center flex-shrink-0 text-gray-400 text-3xl">📦</div>`
            }
            <div class="min-w-0 flex-1">
              <div class="text-base font-bold text-gray-900 leading-snug">${title}</div>
              ${payload.price ? `<div class="text-base font-extrabold mt-1" style="color: #15803d;">${price} ₫</div>` : ""}
              ${payload.isPreorder ? `<div class="text-xs font-semibold mt-1" style="color: #b45309;">Preorder${payload.deliveryDate ? ` · est. delivery ${escapeHtml(new Date(payload.deliveryDate).toLocaleDateString("vi-VN"))}` : ""}</div>` : ""}
              <span class="text-xs mt-1.5 font-semibold px-3 py-1.5 rounded-lg inline-block" style="background: #ecfdf5; color: #15803d;">
                View product →
              </span>
            </div>
          </a>
          ${hasPlatformProduct ? `<button type="button" data-product-box-cart class="h-10 w-10 shrink-0 rounded-xl border border-emerald-200 bg-white text-emerald-700 transition hover:border-emerald-400 hover:bg-emerald-50 active:scale-95" aria-label="Add ${title} to cart" title="Add to cart">🛒</button>` : ""}
        </div>
      `;

      const addButton = card.querySelector<HTMLButtonElement>("[data-product-box-cart]");
      if (addButton && payload.rewardId) {
        addButton.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          addItemToClientCart({
            id: payload.rewardId!,
            title: payload.title,
            image: payload.imageUrl || "",
            price: Number(payload.price) || 0,
            campaignId: payload.campaignId || null,
            isPreorder: payload.isPreorder === true,
            deliveryDate: payload.deliveryDate || null,
          });
          addButton.textContent = "✓";
          addButton.setAttribute("aria-label", `Added ${payload.title} to cart`);
          addButton.title = "Added to cart";
          window.setTimeout(() => {
            addButton.textContent = "🛒";
            addButton.setAttribute("aria-label", `Add ${payload.title} to cart`);
            addButton.title = "Add to cart";
          }, 1400);
        });
      }

      card.setAttribute("data-rendered", "true");
      slot.replaceWith(card);
    });
  }, []);

  useEffect(() => {
    renderBoxes();
  }, [renderBoxes]);

  return null;
}
