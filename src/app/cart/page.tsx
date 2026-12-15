"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCart } from "@/components/products/CartProvider";
import AddressBook, { type AddressBookHandle } from "@/components/profile/AddressBook";
import { formatVND } from "@/lib/utils";
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  Building2,
  ShieldCheck,
  Truck,
  CheckCircle2,
  Sparkles,
  Ticket,
  ChevronRight,
  MessageCircle,
  FlaskConical,
  ExternalLink,
  Store,
  Clock,
  ArrowRight,
  Info,
} from "lucide-react";
import { toast } from "sonner";

export default function CartPage() {
  const { items, totalCount, totalPrice, changeQty, removeItem, clearCart } = useCart();
  const { data: session, status } = useSession();
  const router = useRouter();

  const [paymentMethod, setPaymentMethod] = useState<"ONLINE" | "COD">("ONLINE");
  const [shippingMethod, setShippingMethod] = useState<"STANDARD" | "EXPRESS">("STANDARD");
  const [digitalShipping, setDigitalShipping] = useState<"EMAIL" | "DOWNLOAD">("EMAIL");
  const [shippingAddress, setShippingAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const addressBook = useRef<AddressBookHandle>(null);

  // Voucher state
  const [voucherCode, setVoucherCode] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; discount: number } | null>(null);
  const [voucherError, setVoucherError] = useState("");

  // Simulation mode detection
  const [isSimMode, setIsSimMode] = useState(false);

  // Per-shop shipping estimates from calculation API
  const [acceptedCheckoutConsent, setAcceptedCheckoutConsent] = useState(false);
  const [shippingQuote, setShippingQuote] = useState<{
    fee: number;
    carrier: string;
    estimatedDelivery: string;
    isSimulated: boolean;
  }>({
    fee: 0,
    carrier: "GHN Standard",
    estimatedDelivery: "2–3 days",
    isSimulated: false,
  });

  // Group items by vendor / shop
  const vendorGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        vendorKey: string;
        vendorName: string;
        vendorAvatar?: string | null;
        campaignId?: string | null;
        items: typeof items;
        subtotal: number;
      }
    >();

    for (const item of items) {
      const key = item.sellerName || item.campaignId || "Official Tu Te store";
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
        existing.subtotal += item.price * item.qty;
      } else {
        map.set(key, {
          vendorKey: key,
          vendorName: item.sellerName || "Official Tu Te store",
          vendorAvatar: item.sellerAvatar,
          campaignId: item.campaignId,
          items: [item],
          subtotal: item.price * item.qty,
        });
      }
    }
    return Array.from(map.values());
  }, [items]);

  // Check simulation mode on load
  useEffect(() => {
    fetch("/api/admin/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.simulationMode) setIsSimMode(true);
      })
      .catch(() => undefined);
  }, []);

  // Fetch shipping fee estimate when shippingMethod changes
  useEffect(() => {
    if (items.length === 0) return;
    const anyPhysical = items.some((i) => !i.isPreorder || i.deliveryDate);
    if (!anyPhysical) {
      setShippingQuote({
        fee: 0,
        carrier: "Digital delivery",
        estimatedDelivery: "Instant delivery",
        isSimulated: false,
      });
      return;
    }

    fetch("/api/shipping/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        serviceType: shippingMethod,
        weightGrams: items.reduce((s, i) => s + i.qty * 300, 200),
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success) {
          setShippingQuote({
            fee: shippingMethod === "EXPRESS" ? 30000 : 0, // Platform cartExpressFee: standard is free, express is 30,000 ₫
            carrier: data.carrier.includes("SIM") ? "Simulated GHN" : "GHN",
            estimatedDelivery: data.estimatedDelivery || (shippingMethod === "EXPRESS" ? "Same-day delivery" : "2–3 days"),
            isSimulated: Boolean(data.isSimulated),
          });
        }
      })
      .catch(() => undefined);
  }, [items, shippingMethod]);

  // Apply voucher
  const handleApplyVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    setVoucherError("");
    const code = voucherCode.trim().toUpperCase();
    if (!code) return;

    if (code === "FREESHIP" || code === "FREESHIPEXTRA") {
      setAppliedVoucher({ code, discount: 30000 });
      toast.success("Free shipping code applied!");
    } else if (code === "TUTE10K" || code === "GIAM10K") {
      setAppliedVoucher({ code, discount: 10000 });
      toast.success("10,000 ₫ discount applied.");
    } else if (code === "TUTE20K") {
      setAppliedVoucher({ code, discount: 20000 });
      toast.success("20,000 ₫ discount applied.");
    } else {
      setVoucherError("This promo code is invalid or has no uses left.");
    }
  };

  const shippingTotal = shippingQuote.fee;
  const voucherDiscount = appliedVoucher ? Math.min(appliedVoucher.discount, totalPrice + shippingTotal) : 0;
  const finalTotal = Math.max(0, totalPrice + shippingTotal - voucherDiscount);

  async function checkout() {
    if (!session?.user) {
      router.push("/auth/login?callbackUrl=/cart");
      return;
    }
    setLoading(true);
    setError("");

    const committed = addressBook.current
      ? await addressBook.current.commitForCheckout()
      : { ok: true as const, line: shippingAddress };

    if (!committed.ok) {
      setError(committed.error);
      setLoading(false);
      return;
    }

    const submitted = items.map((item) => ({
      id: item.id,
      quantity: item.qty,
      campaignId: item.campaignId || undefined,
    }));

    try {
      const response = await fetch("/api/payments/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: submitted,
          paymentMethod,
          shippingMethod,
          digitalShipping,
          shippingAddress: committed.line,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create an order for the whole cart");

      // Drop checked-out items from the local cart
      try {
        const drop = new Set(submitted.map((line) => line.id));
        const stored = JSON.parse(localStorage.getItem("tutefund_cart") || "[]");
        const next = Array.isArray(stored) ? stored.filter((item) => item && !drop.has(item.id)) : [];
        localStorage.setItem("tutefund_cart", JSON.stringify(next));
        window.dispatchEvent(new CustomEvent("tutefund_cart_change"));
      } catch {
        /* A broken old cart must not block opening the transfer */
      }

      toast.success("Payment order created!");

      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
      } else if (data.confirmationUrl) {
        router.push(data.confirmationUrl);
      } else {
        router.push("/purchases");
      }
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : "Could not create an order for the whole cart");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* 1. HERO BANNER — same style as the homepage */}
      <section className="hero-canvas relative overflow-hidden px-6 pb-8 pt-8 lg:pb-12 lg:pt-10 border-b border-white/40">
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-6 left-[8%] w-80 h-80 bg-gradient-to-br from-fgreen/20 via-fgreen/8 to-transparent rounded-full blur-3xl opacity-70" />
          <div className="absolute top-20 right-[12%] w-80 h-80 bg-gradient-to-tl from-tblue/15 via-transparent to-transparent rounded-full blur-3xl opacity-60" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/60 px-3.5 py-1 text-xs font-bold text-pgreen shadow-sm">
                <ShieldCheck className="w-4 h-4 text-pgreen" />
                <span>MULTI-SELLER COMBINED CHECKOUT · 7-DAY ESCROW PROTECTION</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-black text-dblue drop-shadow-sm tracking-tight">
                Your cart
              </h1>
              <p className="mt-1 text-sm text-gray-600 font-light">
                {items.length === 0
                  ? "Your cart is currently empty"
                  : `${totalCount} products from ${vendorGroups.length} shops · One payment QR for the whole cart`}
              </p>
            </div>

            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-bold text-gray-500 hover:text-red-600 px-4 py-2 rounded-xl border border-gray-200/80 bg-white/60 hover:bg-red-50 transition flex items-center gap-1.5 shadow-sm"
              >
                <Trash2 size={13} /> Clear cart
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 2. CART CONTENTS */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {items.length === 0 ? (
          <div className="glass rounded-3xl border border-white/80 p-12 text-center max-w-xl mx-auto shadow-premium">
            <div className="w-20 h-20 rounded-3xl bg-emerald-50 text-pgreen flex items-center justify-center mx-auto mb-5 border border-emerald-100">
              <ShoppingCart className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-black text-dblue mb-2 font-display">Your cart is empty</h3>
            <p className="text-sm text-gray-500 mb-6 leading-relaxed">
              You have not added a product or reward yet. Explore creative projects and quality products on the marketplace.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/products"
                className="gradient-green text-white font-bold rounded-2xl px-6 py-3 text-sm shadow-md shadow-green-500/20 hover:scale-105 transition-all inline-flex items-center gap-2"
              >
                <span>Explore the Product Marketplace</span>
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/projects"
                className="glass border border-gray-200 text-dblue font-bold rounded-2xl px-6 py-3 text-sm hover:bg-white transition inline-flex items-center gap-2"
              >
                <span>Fundraising project</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT COLUMN (8 cols): products grouped by shop (multi-vendor) */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-6">
              {/* Simulation banner when it is on */}
              {isSimMode && (
                <div className="rounded-3xl border-2 border-amber-300 bg-amber-50/90 p-5 shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-2xl bg-amber-200/80 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                      <FlaskConical size={18} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black uppercase text-amber-900 tracking-wider">
                          Simulation mode is on (whole marketplace)
                        </span>
                        <span className="text-[0.625rem] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full">
                          Sandbox Active
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-amber-900 leading-relaxed font-medium">
                        You can finish escrow checkout immediately without a real transfer. The order creates a fake tracking code so you can test delivery and the seller wallet.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Each shop */}
              {vendorGroups.map((group) => (
                <div
                  key={group.vendorKey}
                  className="glass rounded-3xl border border-white/80 overflow-hidden shadow-card hover:shadow-premium transition-all"
                >
                  {/* Shop header */}
                  <div className="bg-gradient-to-r from-emerald-50/80 via-white/80 to-blue-50/50 px-5 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-white border border-gray-200/80 flex items-center justify-center text-pgreen shadow-xs overflow-hidden shrink-0">
                        {group.vendorAvatar ? (
                          <img src={group.vendorAvatar} alt={group.vendorName} className="w-full h-full object-cover" />
                        ) : (
                          <Store size={20} />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">STORE</span>
                          <span className="inline-flex items-center gap-1 text-[0.6875rem] font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-md">
                            <CheckCircle2 size={11} /> KYC verified
                          </span>
                        </div>
                        <h2 className="text-base font-black text-dblue font-display">{group.vendorName}</h2>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href="/chat"
                        className="px-3 py-1.5 rounded-xl bg-white/80 hover:bg-white text-gray-700 text-xs font-bold border border-gray-200/80 transition flex items-center gap-1.5 shadow-2xs"
                      >
                        <MessageCircle size={13} className="text-pgreen" />
                        <span>Chat with Shop</span>
                      </Link>
                      {group.campaignId && (
                        <Link
                          href={`/storefront/${group.campaignId}`}
                          className="px-3 py-1.5 rounded-xl bg-white/80 hover:bg-white text-gray-700 text-xs font-bold border border-gray-200/80 transition flex items-center gap-1.5 shadow-2xs"
                        >
                          <ExternalLink size={13} className="text-tblue" />
                          <span>View shop</span>
                        </Link>
                      )}
                    </div>
                  </div>

                  {/* Products in this shop */}
                  <div className="divide-y divide-gray-100/80">
                    {group.items.map((item) => (
                      <div key={item.id} className="p-5 flex flex-col sm:flex-row gap-4 hover:bg-gray-50/50 transition">
                        <Link href={`/products/${item.id}`} className="shrink-0">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.title}
                              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-gray-200/80 shadow-xs hover:scale-105 transition-transform"
                            />
                          ) : (
                            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gray-100 flex items-center justify-center border border-gray-200 text-gray-300">
                              <ShoppingCart size={24} />
                            </div>
                          )}
                        </Link>

                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <Link
                              href={`/products/${item.id}`}
                              className="block text-sm sm:text-base font-bold text-dblue hover:text-pgreen line-clamp-2 transition leading-snug"
                            >
                              {item.title}
                            </Link>
                            <div className="text-pgreen font-black text-base sm:text-lg mt-1 font-display">
                              {formatVND(item.price)}
                            </div>
                            {item.isPreorder && (
                              <div className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200/60">
                                <Clock size={12} />
                                <span>
                                  Pre-order
                                  {item.deliveryDate ? ` · Expected ${new Date(item.deliveryDate).toLocaleDateString("vi-VN")}` : ""}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-3 border-t border-gray-100">
                            {/* Quantity stepper */}
                            <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 shadow-2xs">
                              <button
                                type="button"
                                onClick={() => changeQty(item.id, item.qty - 1)}
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-600 hover:bg-gray-100 hover:text-pgreen transition"
                                aria-label="Discount"
                              >
                                <Minus size={13} />
                              </button>
                              <span className="text-sm font-bold text-dblue w-8 text-center">{item.qty}</span>
                              <button
                                type="button"
                                onClick={() => changeQty(item.id, item.qty + 1)}
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-600 hover:bg-gray-100 hover:text-pgreen transition"
                                aria-label="Increase"
                              >
                                <Plus size={13} />
                              </button>
                            </div>

                            <div className="flex items-center gap-3">
                              <Link
                                href={`/products/${item.id}?buy=1&qty=${item.qty}`}
                                className="inline-flex items-center gap-1 text-xs font-bold text-gray-600 hover:text-pgreen px-3 py-1.5 rounded-xl border border-gray-200 hover:border-pgreen/40 transition"
                              >
                                Buy separately
                              </Link>
                              <button
                                type="button"
                                onClick={() => removeItem(item.id)}
                                className="text-xs font-bold text-gray-400 hover:text-red-600 flex items-center gap-1 transition px-2 py-1"
                              >
                                <Trash2 size={13} /> Delete
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Line total */}
                        <div className="text-right sm:shrink-0 flex sm:flex-col justify-between sm:justify-start items-center sm:items-end pt-2 sm:pt-0">
                          <span className="text-xs text-gray-400 sm:hidden">Amount:</span>
                          <span className="text-base sm:text-lg font-black text-dblue font-display">
                            {formatVND(item.price * item.qty)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Shop subtotal */}
                  <div className="bg-gray-50/80 px-5 py-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600 font-semibold">
                    <span className="flex items-center gap-1.5">
                      <Truck size={14} className="text-pgreen" /> Shop shipping: {shippingQuote.carrier} ({shippingQuote.estimatedDelivery})
                    </span>
                    <div className="flex items-center gap-2">
                      <span>Shop subtotal:</span>
                      <span className="text-sm font-black text-dblue">
                        {formatVND(group.subtotal)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Trust badges footer */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="glass rounded-2xl p-4 border border-white/80 flex items-start gap-3 shadow-xs">
                  <ShieldCheck className="w-5 h-5 text-pgreen shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-dblue">7-day escrow protection</h4>
                    <p className="text-[0.6875rem] text-gray-500 mt-0.5">Funds held in escrow and released only when the buyer is satisfied.</p>
                  </div>
                </div>
                <div className="glass rounded-2xl p-4 border border-white/80 flex items-start gap-3 shadow-xs">
                  <Truck className="w-5 h-5 text-tblue shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-dblue">Linked waybills</h4>
                    <p className="text-[0.6875rem] text-gray-500 mt-0.5">Automatically split Sub-Orders and sync with GHN / Viettel Post.</p>
                  </div>
                </div>
                <div className="glass rounded-2xl p-4 border border-white/80 flex items-start gap-3 shadow-xs">
                  <CreditCard className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-dblue">Secure Bank Transfer</h4>
                    <p className="text-[0.6875rem] text-gray-500 mt-0.5">Scan the SePay VietQR for the exact amount.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN (4 cols): payment and delivery */}
            <div className="lg:col-span-5 xl:col-span-4 space-y-6">
              <div className="glass rounded-3xl border border-white/80 p-6 shadow-premium sticky top-24 space-y-6">
                <div>
                  <h3 className="text-lg font-black text-dblue font-display flex items-center gap-2">
                    <span>Combined order payment</span>
                    <Sparkles size={16} className="text-pgreen" />
                  </h3>
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                    One VietQR for the whole cart across {vendorGroups.length} shops.
                  </p>
                </div>

                {error && (
                  <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700 leading-relaxed">
                    {error}
                  </div>
                )}

                {/* Payment method */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-400 block mb-2">
                    Payment method
                  </label>
                  <div className="grid grid-cols-1 gap-2.5">
                    <label
                      className={`cursor-pointer rounded-2xl border-2 p-3.5 flex items-start gap-3 transition ${paymentMethod === "ONLINE"
                          ? "border-pgreen bg-emerald-50/50 shadow-xs"
                          : "border-gray-200/80 bg-white hover:border-gray-300"
                        }`}
                    >
                      <input
                        type="radio"
                        className="sr-only"
                        checked={paymentMethod === "ONLINE"}
                        onChange={() => setPaymentMethod("ONLINE")}
                      />
                      <div className="w-8 h-8 rounded-xl bg-emerald-100 text-pgreen flex items-center justify-center shrink-0 mt-0.5">
                        <CreditCard size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-bold text-dblue block">Scan VietQR (Escrow)</span>
                        <span className="text-xs text-gray-500 block mt-0.5">
                          Reconciled automatically. Funds are held safely for 7 days in an intermediary account
                        </span>
                      </div>
                    </label>

                    <label
                      className={`cursor-pointer rounded-2xl border-2 p-3.5 flex items-start gap-3 transition ${paymentMethod === "COD"
                          ? "border-amber-500 bg-amber-50/50 shadow-xs"
                          : "border-gray-200/80 bg-white hover:border-gray-300"
                        }`}
                    >
                      <input
                        type="radio"
                        className="sr-only"
                        checked={paymentMethod === "COD"}
                        onChange={() => setPaymentMethod("COD")}
                      />
                      <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                        <Truck size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-bold text-dblue block">Cash on delivery (COD)</span>
                        <span className="text-xs text-gray-500 block mt-0.5">
                          Only when every item is a physical product already in stock
                        </span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Shipping */}
                <div className="space-y-3 pt-2 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Physical shipping</span>
                    <span className="text-xs text-pgreen font-bold">{shippingQuote.carrier}</span>
                  </div>
                  <select
                    value={shippingMethod}
                    onChange={(e) => setShippingMethod(e.target.value as "STANDARD" | "EXPRESS")}
                    className="w-full rounded-2xl border border-gray-200/90 bg-white px-3.5 py-2.5 text-xs font-semibold text-dblue focus:border-pgreen focus:ring-1 focus:ring-pgreen transition"
                  >
                    <option value="STANDARD">Standard (GHN) · Free on the platform</option>
                    <option value="EXPRESS">GHN Express · +30,000 ₫</option>
                  </select>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Digital rewards / Content</span>
                  </div>
                  <select
                    value={digitalShipping}
                    onChange={(e) => setDigitalShipping(e.target.value as "EMAIL" | "DOWNLOAD")}
                    className="w-full rounded-2xl border border-gray-200/90 bg-white px-3.5 py-2.5 text-xs font-semibold text-dblue focus:border-pgreen focus:ring-1 focus:ring-pgreen transition"
                  >
                    <option value="EMAIL">Send code / documents by email</option>
                    <option value="DOWNLOAD">Download directly in your personal Library</option>
                  </select>
                </div>

                {/* Shipping address */}
                <div className="space-y-2 pt-2 border-t border-gray-100">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-400 block">
                    Shipping address
                  </span>
                  {session?.user ? (
                    <div className="rounded-2xl border border-gray-200/80 bg-white/70 p-3">
                      <AddressBook ref={addressBook} mode="checkout" onSelect={setShippingAddress} />
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-gray-50 p-3.5 text-xs text-gray-500 border border-gray-200/70">
                      Sign in to choose or add a shipping address saved on your account.
                    </div>
                  )}
                </div>

                {/* Promo code */}
                <div className="pt-2 border-t border-gray-100">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-400 block mb-2">
                    Promo code
                  </span>
                  <form onSubmit={handleApplyVoucher} className="flex gap-2">
                    <div className="relative flex-1">
                      <Ticket size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={voucherCode}
                        onChange={(e) => setVoucherCode(e.target.value)}
                        placeholder="Enter a code (e.g. FREESHIP, TUTE10K)"
                        className="w-full rounded-xl border border-gray-200/90 bg-white pl-9 pr-3 py-2 text-xs font-bold text-dblue placeholder:text-gray-400 uppercase focus:border-pgreen focus:ring-1 focus:ring-pgreen"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-dblue hover:bg-slate-800 text-white text-xs font-bold transition shrink-0"
                    >
                      Apply
                    </button>
                  </form>
                  {voucherError && <p className="text-[0.6875rem] text-red-600 font-semibold mt-1.5">{voucherError}</p>}
                  {appliedVoucher && (
                    <div className="mt-2 flex items-center justify-between bg-emerald-50 border border-emerald-200/80 rounded-xl px-3 py-1.5 text-xs font-bold text-emerald-800">
                      <span>Code {appliedVoucher.code}: -{appliedVoucher.discount.toLocaleString("vi-VN")} ₫</span>
                      <button
                        type="button"
                        onClick={() => setAppliedVoucher(null)}
                        className="text-gray-400 hover:text-red-600 text-xs"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                {/* Totals */}
                <div className="pt-4 border-t border-gray-200 space-y-2.5 text-xs">
                  <div className="flex justify-between text-gray-600 font-medium">
                    <span>Items ({totalCount}):</span>
                    <span className="font-bold text-dblue">{formatVND(totalPrice)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600 font-medium">
                    <span>Shipping ({vendorGroups.length} shops):</span>
                    <span className="font-bold text-dblue">
                      {shippingTotal === 0 ? "Free" : `+${formatVND(shippingTotal)}`}
                    </span>
                  </div>
                  {voucherDiscount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-bold">
                      <span>Voucher discount:</span>
                      <span>-{formatVND(voucherDiscount)}</span>
                    </div>
                  )}
                  <div className="pt-3 border-t border-gray-200 flex justify-between items-baseline">
                    <div>
                      <span className="text-sm font-black text-dblue block font-display">TOTAL DUE</span>
                      <span className="text-[0.625rem] text-gray-400 font-normal">Includes VAT & buyer protection fee</span>
                    </div>
                    <span className="text-2xl font-black text-pgreen font-display">
                      {formatVND(finalTotal)}
                    </span>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700 leading-relaxed cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedCheckoutConsent}
                    onChange={(e) => setAcceptedCheckoutConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-pgreen focus:ring-pgreen"
                  />
                  <span>
                    Tôi đồng ý xử lý thông tin đặt hàng (tên, SĐT, email, địa chỉ giao hàng) và chia sẻ cho Creator &amp; đơn vị vận chuyển (GHN) để thực hiện đơn hàng theo{" "}
                    <Link href="/policy/privacy" target="_blank" className="font-semibold text-pgreen underline">Chính sách Bảo vệ Dữ liệu Cá nhân</Link>.
                  </span>
                </label>

                {/* Checkout button */}
                <button
                  type="button"
                  onClick={() => {
                    void fetch("/api/me/consents", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ purpose: "CHECKOUT_FULFILLMENT", granted: true }),
                    }).catch(() => undefined);
                    checkout();
                  }}
                  disabled={loading || status === "loading" || (Boolean(session?.user) && !acceptedCheckoutConsent)}
                  data-btn-type="gradient"
                  className="w-full gradient-green py-4 rounded-2xl font-bold text-sm shadow-md shadow-green-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2"
                  style={{ color: "var(--app-btn-gradient-active-fg, var(--app-btn-gradient-fg, #ffffff))" }}
                >
                  {loading ? (
                    <span>Creating combined order...</span>
                  ) : session?.user ? (
                    <>
                      <span>Place order and pay ({formatVND(finalTotal)})</span>
                      <ArrowRight size={16} />
                    </>
                  ) : (
                    <span>Log in to check out the whole cart</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
