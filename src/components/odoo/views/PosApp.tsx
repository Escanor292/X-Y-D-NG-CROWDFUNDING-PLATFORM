"use client";

import { useState, useMemo, useRef } from "react";
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  QrCode,
  Banknote,
  Check,
  Package,
  User,
  Clock,
  Lock,
  Barcode,
  Ticket,
  Printer,
  PauseCircle,
  PlayCircle,
  Tag,
} from "lucide-react";
import type { OdooProduct, OdooPosSession } from "../types";
import { vnd, vietqrImage } from "@/lib/odoo/money";
import { ThermalReceiptModal } from "./ThermalReceiptModal";

interface Props {
  products: OdooProduct[];
  searchQuery: string;
  activeSubTab: string;
  posSession?: OdooPosSession | null;
  onPosCheckout: (data: {
    items: { rewardId?: string; name: string; price: number; qty: number }[];
    paymentMethod: "cash" | "qr";
    customerName: string;
    totalAmount: number;
  }) => Promise<any>;
  onCloseSession?: (countedCash: number) => Promise<any>;
  onOpenSession?: (openingCash: number) => Promise<any>;
}

interface CartItem {
  id: string;
  title: string;
  price: number;
  qty: number;
  stock: number | null;
}

interface HeldCart {
  id: string;
  label: string;
  items: CartItem[];
  customerName: string;
  voucherCode: string;
}

export function PosApp({
  products,
  searchQuery,
  activeSubTab,
  posSession,
  onPosCheckout,
  onCloseSession,
  onOpenSession,
}: Props) {
  // Multiple carts / Hold order state
  const [carts, setCarts] = useState<HeldCart[]>([
    { id: "cart-1", label: "Order 1", items: [], customerName: "Walk-in at the counter", voucherCode: "" },
  ]);
  const [activeCartId, setActiveCartId] = useState<string>("cart-1");

  const currentCart = carts.find((c) => c.id === activeCartId) || carts[0];
  const cartItems = currentCart.items;

  // Barcode scanner input
  const [barcodeInput, setBarcodeInput] = useState("");
  const barcodeRef = useRef<HTMLInputElement>(null);

  // Voucher state
  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; discount: number; type: "percent" | "fixed" } | null>(null);

  // Modals
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [thermalReceiptOpen, setThermalReceiptOpen] = useState(false);
  const [payMethod, setPayMethod] = useState<"cash" | "qr">("cash");
  const [tenderAmount, setTenderAmount] = useState<number>(0);
  const [customerName, setCustomerName] = useState<string>("Walk-in at the counter");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastCompletedOrder, setLastCompletedOrder] = useState<any | null>(null);

  // Session states
  const [countedCashInput, setCountedCashInput] = useState<number>(0);
  const [openingCashInput, setOpeningCashInput] = useState<number>(2000000);
  const [isHandlingSession, setIsHandlingSession] = useState(false);

  // Filter products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchTitle = p.title.toLowerCase().includes(q);
        const matchSku = (p.sku || "").toLowerCase().includes(q);
        const matchCampaign = (p.campaigns?.title || "").toLowerCase().includes(q);
        if (!matchTitle && !matchSku && !matchCampaign) return false;
      }
      return true;
    });
  }, [products, searchQuery]);

  // Cart operations for active cart
  const updateCurrentCartItems = (newItems: CartItem[]) => {
    setCarts((prev) =>
      prev.map((c) => (c.id === activeCartId ? { ...c, items: newItems } : c))
    );
  };

  const addToCart = (product: OdooProduct) => {
    const existing = cartItems.find((item) => item.id === product.id);
    if (existing) {
      updateCurrentCartItems(
        cartItems.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        )
      );
    } else {
      updateCurrentCartItems([
        ...cartItems,
        {
          id: product.id,
          title: product.title,
          price: Number(product.price || 0),
          qty: 1,
          stock: product.stock,
        },
      ]);
    }
  };

  const updateQty = (id: string, delta: number) => {
    updateCurrentCartItems(
      cartItems
        .map((item) => {
          if (item.id === id) {
            const newQty = item.qty + delta;
            return newQty > 0 ? { ...item, qty: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (id: string) => {
    updateCurrentCartItems(cartItems.filter((item) => item.id !== id));
  };

  const clearCart = () => updateCurrentCartItems([]);

  // Barcode quick add
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim().toLowerCase();
    if (!code) return;

    const hit = products.find(
      (p) =>
        (p.sku && p.sku.toLowerCase() === code) ||
        p.id.toLowerCase().includes(code) ||
        p.title.toLowerCase().includes(code)
    );

    if (hit) {
      addToCart(hit);
      setBarcodeInput("");
    } else {
      alert(`No product found for barcode: "${code}"`);
    }
  };

  // Hold / Park Cart (park the current order)
  const handleHoldCart = () => {
    const newCartId = `cart-${Date.now()}`;
    const newCartLabel = `Order ${carts.length + 1}`;
    const newCart: HeldCart = {
      id: newCartId,
      label: newCartLabel,
      items: [],
      customerName: "Walk-in at the counter",
      voucherCode: "",
    };
    setCarts([...carts, newCart]);
    setActiveCartId(newCartId);
  };

  const handleRemoveHeldCart = (cartId: string) => {
    if (carts.length <= 1) {
      clearCart();
      return;
    }
    const remaining = carts.filter((c) => c.id !== cartId);
    setCarts(remaining);
    setActiveCartId(remaining[0].id);
  };

  // Voucher logic
  const handleApplyVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    const code = voucherInput.trim().toUpperCase();
    if (!code) return;

    if (code === "TUTE10") {
      setAppliedVoucher({ code, discount: 10, type: "percent" });
      alert("Code TUTE10 applied (10% off)!");
    } else if (code === "VIP50") {
      setAppliedVoucher({ code, discount: 50000, type: "fixed" });
      alert("Code VIP50 applied (50.000 ₫ off)!");
    } else if (code === "FREESHIP") {
      setAppliedVoucher({ code, discount: 30000, type: "fixed" });
      alert("Code FREESHIP applied (Free shipping 30.000 ₫)!");
    } else {
      alert("Invalid or expired voucher code!");
    }
    setVoucherInput("");
  };

  // Financial calculations
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discountAmount = useMemo(() => {
    if (!appliedVoucher) return 0;
    if (appliedVoucher.type === "percent") {
      return Math.round((subtotal * appliedVoucher.discount) / 100);
    }
    return Math.min(subtotal, appliedVoucher.discount);
  }, [subtotal, appliedVoucher]);

  const totalAmount = Math.max(0, subtotal - discountAmount);
  const changeDue = Math.max(0, tenderAmount - totalAmount);
  const loyaltyPointsEarned = Math.round(totalAmount * 0.01); // 1% accrual

  const handleStartCheckout = () => {
    if (cartItems.length === 0) return;
    setTenderAmount(totalAmount);
    setCheckoutModalOpen(true);
  };

  const handleCompleteOrder = async () => {
    try {
      setIsSubmitting(true);
      const res = await onPosCheckout({
        items: cartItems.map((c) => ({
          rewardId: c.id,
          name: c.title,
          price: c.price,
          qty: c.qty,
        })),
        paymentMethod: payMethod,
        customerName: customerName || "Walk-in at the counter",
        totalAmount,
      });

      const completed = {
        orderCode: res?.order?.transferCode || `POS-${Date.now().toString().slice(-6)}`,
        items: [...cartItems],
        subtotal,
        discountAmount,
        totalAmount,
        tenderAmount,
        changeDue,
        payMethod,
        customerName,
        createdAt: new Date().toLocaleString("vi-VN"),
      };

      setLastCompletedOrder(completed);
      setCheckoutModalOpen(false);
      clearCart();
      setAppliedVoucher(null);
      // Auto open thermal receipt for instant printing!
      setThermalReceiptOpen(true);
    } catch (err: any) {
      alert("Error creating POS order: " + (err?.message || ""));
    } finally {
      setIsSubmitting(false);
    }
  };

  // VietQR Code image
  const vietQrUrl = useMemo(() => {
    if (totalAmount <= 0) return "";
    return vietqrImage(
      "Vietcombank",
      "0000000001",
      totalAmount,
      `TUTE POS ${Date.now().toString().slice(-5)}`,
      "HO KINH DOANH TU TE"
    );
  }, [totalAmount]);

  // Session Handlers
  const handleCloseSession = async () => {
    if (!onCloseSession) return;
    try {
      setIsHandlingSession(true);
      await onCloseSession(countedCashInput);
      alert("Sales session ended successfully!");
    } finally {
      setIsHandlingSession(false);
    }
  };

  const handleOpenSession = async () => {
    if (!onOpenSession) return;
    try {
      setIsHandlingSession(true);
      await onOpenSession(openingCashInput);
      alert("New register shift opened!");
    } finally {
      setIsHandlingSession(false);
    }
  };

  // Session Management View
  if (activeSubTab === "session") {
    const isSessionOpen = posSession?.status === "OPEN";
    const expectedDrawerCash = (posSession?.openingCash || 0) + (posSession?.totalCashSales || 0);

    return (
      <div className="p-4 md:p-6 max-w-4xl space-y-6">
        <div className="pb-3 border-b border-gray-200">
          <h1 className="text-lg font-bold text-gray-900 tracking-tight">
            POS cashier session
          </h1>
          <p className="text-xs text-gray-500">
            Control the cash drawer, the opening balance, and revenue when a shift is handed over
          </p>
        </div>

        {isSessionOpen ? (
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Session status:
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="font-bold text-base text-gray-900">
                    Shift open ({posSession?.id})
                  </span>
                </div>
              </div>
              <div className="text-right text-xs text-gray-500">
                <Clock className="h-3.5 w-3.5 inline mr-1" />
                Opened at: {new Date(posSession?.openedAt || Date.now()).toLocaleTimeString("vi-VN")}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                <div className="text-xs text-gray-500 font-medium">Opening cash (drawer)</div>
                <div className="text-lg font-bold text-gray-900 mt-1">
                  {vnd(posSession?.openingCash || 0)}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                <div className="text-xs text-gray-500 font-medium">Cash collected this shift</div>
                <div className="text-lg font-bold text-emerald-600 mt-1">
                  +{vnd(posSession?.totalCashSales || 0)}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
                <div className="text-xs text-gray-500 font-medium">Collected via VietQR</div>
                <div className="text-lg font-bold text-blue-600 mt-1">
                  +{vnd(posSession?.totalQrSales || 0)}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-emerald-800">
                  Expected cash in the drawer:
                </div>
                <div className="text-2xl font-black text-emerald-700 mt-0.5">
                  {vnd(expectedDrawerCash)}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <label className="block text-[0.6875rem] text-gray-600 font-medium mb-1">
                    Cash actually counted:
                  </label>
                  <input
                    type="number"
                    value={countedCashInput || ""}
                    onChange={(e) => setCountedCashInput(Number(e.target.value) || 0)}
                    placeholder={String(expectedDrawerCash)}
                    className="h-8 w-32 px-2 text-right rounded border border-gray-300 font-bold text-xs"
                  />
                </div>
                <button
                  disabled={isHandlingSession}
                  onClick={handleCloseSession}
                  className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition flex items-center gap-1.5 self-end"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>End shift & close drawer</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 p-8 shadow-sm text-center max-w-lg mx-auto space-y-4">
            <div className="h-12 w-12 rounded-full bg-emerald-100 text-pgreen mx-auto flex items-center justify-center">
              <Banknote className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-gray-900">Start a new cashier session</h3>
            <p className="text-xs text-gray-500">
              Enter the cash already in the drawer so the cashier can start the shift
            </p>
            <div className="max-w-xs mx-auto">
              <input
                type="number"
                value={openingCashInput}
                onChange={(e) => setOpeningCashInput(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 text-center text-base font-bold text-gray-900 rounded-xl border border-gray-300"
              />
            </div>
            <button
              disabled={isHandlingSession}
              onClick={handleOpenSession}
              className="px-6 py-2.5 rounded-xl bg-pgreen hover:brightness-95 text-white text-xs font-bold transition shadow"
            >
              Open shift
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-3rem)] overflow-hidden bg-gray-50">
      {/* Left: Product Catalog & Barcode Scanner */}
      <div className="flex-1 flex flex-col p-4 md:p-6 overflow-hidden">
        {/* Top Action Bar: Barcode quick scan & stats */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 gap-3">
          <div>
            <h1 className="text-lg font-bold text-gray-900 tracking-tight">
              Point of sale (Odoo POS terminal)
            </h1>
            <p className="text-xs text-gray-500">
              Tap a product or gift to add it to the sale
            </p>
          </div>

          {/* Barcode scanner input */}
          <form onSubmit={handleBarcodeSubmit} className="flex items-center gap-1.5">
            <div className="relative">
              <Barcode className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                ref={barcodeRef}
                type="text"
                placeholder="Scan or enter a barcode..."
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                className="h-8 pl-8 pr-3 w-56 rounded-lg border border-gray-300 text-xs bg-white focus:border-pgreen outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-8 px-3 rounded-lg bg-pgreen text-white text-xs font-semibold hover:brightness-95 transition"
            >
              Add
            </button>
          </form>
        </div>

        {/* Products Grid */}
        <div className="flex-1 overflow-y-auto pr-1">
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400">
              <Package className="h-10 w-10 mb-2 stroke-[1.5]" />
              <p className="text-sm">No products or gifts found</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filteredProducts.map((p) => {
                const inCart = cartItems.find((item) => item.id === p.id);
                const isOutOfStock = p.stock !== null && p.stock <= 0;

                return (
                  <button
                    key={p.id}
                    disabled={isOutOfStock}
                    onClick={() => addToCart(p)}
                    className={`flex flex-col text-left p-3.5 rounded-xl border bg-white shadow-sm transition-all hover:shadow-md hover:border-pgreen relative group ${
                      inCart ? "ring-2 ring-pgreen border-pgreen" : "border-gray-200"
                    } ${isOutOfStock ? "opacity-50 cursor-not-allowed" : ""}`}
                  >
                    {inCart && (
                      <span className="absolute top-2 right-2 h-5 w-5 rounded-full bg-pgreen text-white text-[0.6875rem] font-bold flex items-center justify-center shadow">
                        {inCart.qty}
                      </span>
                    )}

                    <div className="text-xs font-bold text-gray-900 line-clamp-2 group-hover:text-pgreen transition-colors">
                      {p.title}
                    </div>

                    <div className="text-[0.625rem] text-gray-400 font-mono mt-0.5">
                      {p.sku || "SKU-STD"}
                    </div>

                    {p.campaigns?.title && (
                      <div className="text-[0.625rem] text-gray-400 truncate mt-0.5">
                        {p.campaigns.title}
                      </div>
                    )}

                    <div className="mt-auto pt-3 flex items-center justify-between">
                      <div className="text-xs font-bold text-pgreen">
                        {vnd(Number(p.price || 0))}
                      </div>
                      <div className="text-[0.625rem] text-gray-500">
                        {p.stock !== null ? `Stock: ${p.stock}` : "Available"}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right: Cashier Cart, Hold Order & Checkout */}
      <div className="w-full lg:w-96 bg-white border-l border-gray-200 flex flex-col shadow-lg">
        {/* Held-order tabs (Order 1, Order 2, ...) */}
        <div className="px-3 pt-3 pb-2 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {carts.map((c) => (
              <div
                key={c.id}
                onClick={() => setActiveCartId(c.id)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition ${
                  c.id === activeCartId
                    ? "bg-pgreen text-white shadow-sm"
                    : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-100"
                }`}
              >
                <span>{c.label}</span>
                {c.items.length > 0 && (
                  <span className={`text-[0.625rem] px-1 rounded-full ${c.id === activeCartId ? "bg-white/20" : "bg-gray-200"}`}>
                    {c.items.reduce((s, i) => s + i.qty, 0)}
                  </span>
                )}
                {carts.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveHeldCart(c.id);
                    }}
                    className="ml-1 text-xs hover:opacity-75"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            onClick={handleHoldCart}
            className="flex items-center gap-1 text-[0.6875rem] font-bold text-pgreen hover:underline shrink-0"
            title="Hold the current order and open a new cart for the next customer"
          >
            <Plus className="h-3 w-3" />
            <span>Add order</span>
          </button>
        </div>

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {cartItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-gray-400 text-xs text-center">
              <ShoppingCart className="h-8 w-8 mb-2 stroke-[1.5]" />
              <p>Nothing in {currentCart.label} yet</p>
              <p className="text-[0.6875rem] text-gray-400 mt-0.5">Select an item on the left to add to the order</p>
            </div>
          ) : (
            cartItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-2.5 rounded-lg border border-gray-100 bg-gray-50/50 hover:bg-gray-50"
              >
                <div className="flex-1 pr-2">
                  <div className="text-xs font-semibold text-gray-900 line-clamp-1">
                    {item.title}
                  </div>
                  <div className="text-[0.6875rem] text-pgreen font-bold">
                    {vnd(item.price)}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => updateQty(item.id, -1)}
                    className="h-6 w-6 rounded bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-6 text-center text-xs font-bold text-gray-900">
                    {item.qty}
                  </span>
                  <button
                    onClick={() => updateQty(item.id, 1)}
                    className="h-6 w-6 rounded bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => removeFromCart(item.id)}
                    className="ml-1 text-gray-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Voucher Input & Totals Panel */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/70 space-y-2 text-xs">
          {/* Voucher Coupon Form */}
          <form onSubmit={handleApplyVoucher} className="flex gap-1.5 items-center">
            <div className="relative flex-1">
              <Ticket className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              <input
                type="text"
                placeholder="Promo code (e.g. TUTE10, VIP50)..."
                value={voucherInput}
                onChange={(e) => setVoucherInput(e.target.value)}
                className="w-full h-7 pl-7 pr-2 rounded border border-gray-200 text-xs uppercase font-mono"
              />
            </div>
            <button
              type="submit"
              className="h-7 px-2.5 rounded bg-gray-200 hover:bg-pgreen hover:text-white text-gray-700 font-bold text-xs transition"
            >
              Apply
            </button>
          </form>

          {appliedVoucher && (
            <div className="flex items-center justify-between p-1.5 bg-emerald-50 rounded border border-emerald-200 text-[0.6875rem] text-emerald-800 font-semibold">
              <span className="flex items-center gap-1">
                <Tag className="h-3 w-3" />
                Voucher {appliedVoucher.code} ({appliedVoucher.type === "percent" ? `-${appliedVoucher.discount}%` : `-${vnd(appliedVoucher.discount)}`})
              </span>
              <button
                onClick={() => setAppliedVoucher(null)}
                className="text-emerald-700 hover:text-rose-600 font-bold text-xs"
              >
                ×
              </button>
            </div>
          )}

          <div className="flex justify-between text-gray-600">
            <span>Subtotal ({cartItems.reduce((s, i) => s + i.qty, 0)} items):</span>
            <span className="font-semibold text-gray-900">{vnd(subtotal)}</span>
          </div>

          {discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>Voucher discount:</span>
              <span>−{vnd(discountAmount)}</span>
            </div>
          )}

          <div className="flex justify-between text-[0.6875rem] text-gray-500">
            <span>Member accrual (1%):</span>
            <span className="font-semibold text-emerald-700">+{loyaltyPointsEarned} pts</span>
          </div>

          <div className="pt-2 border-t border-gray-200 flex justify-between items-baseline">
            <span className="text-sm font-bold text-gray-900">Total payment:</span>
            <span className="text-lg font-black text-pgreen">{vnd(totalAmount)}</span>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              disabled={cartItems.length === 0}
              onClick={handleStartCheckout}
              className="col-span-2 py-2.5 rounded-xl bg-gradient-to-r from-pgreen to-fgreen hover:opacity-95 text-white font-bold text-sm shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Banknote className="h-4 w-4" />
              <span>Pay now ({vnd(totalAmount)})</span>
            </button>
          </div>
        </div>
      </div>

      {/* POS Checkout & VietQR Modal */}
      {checkoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900">
                Collect payment ({vnd(totalAmount)})
              </h3>
              <button
                onClick={() => setCheckoutModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              {/* Customer Name */}
              <div>
                <label className="block text-gray-600 font-medium mb-1">
                  Customer name:
                </label>
                <div className="relative">
                  <User className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Walk-in at the counter..."
                    className="w-full h-8 pl-8 pr-3 rounded-lg border border-gray-200 text-xs"
                  />
                </div>
              </div>

              {/* Payment Method Switcher */}
              <div>
                <label className="block text-gray-600 font-medium mb-1">
                  Payment method:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setPayMethod("cash")}
                    className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg border font-semibold transition ${
                      payMethod === "cash"
                        ? "bg-pgreen text-white border-pgreen"
                        : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    <Banknote className="h-4 w-4" />
                    <span>Cash</span>
                  </button>

                  <button
                    onClick={() => setPayMethod("qr")}
                    className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg border font-semibold transition ${
                      payMethod === "qr"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                    }`}
                  >
                    <QrCode className="h-4 w-4" />
                    <span>VietQR transfer</span>
                  </button>
                </div>
              </div>

              {/* Payment Details */}
              {payMethod === "cash" ? (
                <div className="space-y-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Tendered:</span>
                    <input
                      type="number"
                      value={tenderAmount || ""}
                      onChange={(e) => setTenderAmount(Number(e.target.value) || 0)}
                      className="w-32 h-8 text-right font-bold text-gray-900 rounded border border-gray-300 px-2 text-sm"
                    />
                  </div>

                  {/* Quick tender buttons */}
                  <div className="flex gap-1.5 flex-wrap">
                    {[50000, 100000, 200000, 500000].map((amt) => (
                      <button
                        key={amt}
                        onClick={() => setTenderAmount(amt)}
                        className="px-2 py-1 rounded bg-white border border-gray-200 text-[0.6875rem] font-semibold text-gray-700 hover:bg-gray-100"
                      >
                        {vnd(amt)}
                      </button>
                    ))}
                  </div>

                  <div className="flex justify-between pt-2 border-t border-gray-200 text-sm">
                    <span className="font-semibold text-gray-700">Change to return:</span>
                    <span className="font-bold text-emerald-600">{vnd(changeDue)}</span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-3 bg-white rounded-xl border border-emerald-200 text-center">
                  <p className="text-[0.6875rem] text-gray-500 mb-2">
                    The customer scans the VietQR below with a banking app
                  </p>
                  {vietQrUrl && (
                    <img
                      src={vietQrUrl}
                      alt="VietQR"
                      className="h-48 w-48 object-contain rounded-lg border border-gray-200 shadow-sm"
                    />
                  )}
                  <div className="mt-2 text-xs font-bold text-emerald-700">
                    Amount: {vnd(totalAmount)}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-gray-100 flex gap-2">
              <button
                onClick={() => setCheckoutModalOpen(false)}
                className="flex-1 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 transition"
              >
                Cancel
              </button>
              <button
                disabled={isSubmitting || (payMethod === "cash" && tenderAmount < totalAmount)}
                onClick={handleCompleteOrder}
                className="flex-1 py-2 rounded-xl bg-pgreen hover:brightness-95 text-white text-xs font-bold shadow transition disabled:opacity-50"
              >
                {isSubmitting ? "Processing..." : "Confirm & complete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Thermal Receipt Modal K80 */}
      {lastCompletedOrder && (
        <ThermalReceiptModal
          isOpen={thermalReceiptOpen}
          onClose={() => setThermalReceiptOpen(false)}
          orderCode={lastCompletedOrder.orderCode}
          items={lastCompletedOrder.items}
          subtotal={lastCompletedOrder.subtotal}
          discountAmount={lastCompletedOrder.discountAmount}
          totalAmount={lastCompletedOrder.totalAmount}
          tenderAmount={lastCompletedOrder.tenderAmount}
          changeDue={lastCompletedOrder.changeDue}
          payMethod={lastCompletedOrder.payMethod}
          customerName={lastCompletedOrder.customerName}
          createdAt={lastCompletedOrder.createdAt}
        />
      )}
    </div>
  );
}
