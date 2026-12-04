"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { CreditCard, Mail, Package, ShoppingBag } from "lucide-react";
import Modal from "@/components/ui/Modal";
import StructuredAddressForm from "@/components/address/StructuredAddressForm";
import { parseAddressLine } from "@/lib/vn-address";
import { formatVND } from "@/lib/utils";

type FulfillmentType = "PHYSICAL" | "EMAIL" | "DOWNLOAD" | "LICENSE_KEY" | "DIGITAL_COMIC";

interface ProductPurchaseButtonProps {
  rewardId: string;
  title: string;
  minAmount: number;
  stock: number | null;
  maxQuantity?: number | null;
  availability?: "AVAILABLE" | "DEVELOPMENT";
  isPreorder?: boolean;
  deliveryDate?: string | null;
  onlineDepositPercent?: number;
  codDepositPercent?: number;
  fulfillmentType?: FulfillmentType;
  campaignId?: string | null;
}

export function ProductPurchaseButton({
  rewardId,
  title,
  minAmount,
  stock,
  maxQuantity,
  availability = "AVAILABLE",
  isPreorder = false,
  deliveryDate,
  onlineDepositPercent = 30,
  codDepositPercent = 50,
  fulfillmentType = "PHYSICAL",
  campaignId,
}: ProductPurchaseButtonProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(searchParams.get("buy") === "1");
  const [quantity, setQuantity] = useState(Math.min(99, Math.max(1, Number(searchParams.get("qty") || 1) || 1)));
  const [paymentMethod, setPaymentMethod] = useState<"ONLINE" | "COD">("ONLINE");
  const [shippingMethod, setShippingMethod] = useState<"STANDARD" | "EXPRESS" | "EMAIL" | "DOWNLOAD">(fulfillmentType === "PHYSICAL" ? "STANDARD" : "EMAIL");
  const [shippingAddress, setShippingAddress] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isDigital = fulfillmentType !== "PHYSICAL";
  const maxAllowed = Math.min(99, maxQuantity || 99, stock ?? 99);
  const shippingFee = !isDigital && shippingMethod === "EXPRESS" ? 30000 : 0;
  const orderValue = minAmount * quantity;
  const total = orderValue + shippingFee;
  const codDeposit = Math.round(orderValue * codDepositPercent / 100);
  const savedEmail = session?.user?.email || "";
  const savedAddress = (session?.user as { shippingAddress?: string } | undefined)?.shippingAddress || "";
  const savedReady = parseAddressLine(savedAddress).ok ? savedAddress : "";

  useEffect(() => {
    if (searchParams.get("buy") === "1") setOpen(true);
  }, [searchParams]);

  useEffect(() => {
    setShippingMethod(isDigital ? "EMAIL" : "STANDARD");
  }, [isDigital]);

  const deliveryOptions = useMemo(() => isDigital ? [
    { id: "EMAIL" as const, label: "Send by email", description: "Get the code or link in your confirmation email" },
    { id: "DOWNLOAD" as const, label: "Library", description: "Log in to access your items again" },
  ] : [
    { id: "STANDARD" as const, label: "Standard delivery", description: "Free shipping" },
    { id: "EXPRESS" as const, label: "Express delivery", description: "+30,000₫" },
  ], [isDigital]);

  async function submit() {
    setLoading(true);
    setError("");
    try {
      if (!savedEmail && !guestEmail.trim()) throw new Error(isDigital ? "Please enter an email to receive the digital asset" : "Please enter an email for this order");
      if (!isDigital && !savedReady && !shippingAddress.trim()) throw new Error("Select province/city and ward/commune, then enter the house number and street");
      if (paymentMethod === "COD" && (isDigital || (!isPreorder && availability !== "AVAILABLE"))) throw new Error(isPreorder ? "Pre-order COD requires a deposit upfront" : "COD applies only to in-stock physical products");

      const response = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: campaignId || undefined,
          rewardId,
          amount: minAmount,
          quantity,
          paymentMethod,
          shippingMethod,
          shippingAddress: isDigital ? undefined : (savedReady || shippingAddress),
          guestEmail: savedEmail || guestEmail,
          displayName: session?.user?.name || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create the order");
      if (data.paymentUrl) window.location.href = data.paymentUrl;
      else if (data.confirmationUrl) router.push(data.confirmationUrl);
      else router.push(`/payment-success?status=pending&ref=${encodeURIComponent(data.transactionId || data.pledgeId)}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not create the order");
      setLoading(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} data-btn-type="gradient" className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 gradient-green font-bold rounded-xl hover:brightness-105 transition-all shadow-sm" style={{ color: "var(--app-btn-gradient-active-fg, var(--app-btn-gradient-fg, #ffffff))" }}>
        <ShoppingBag size={18} /> Buy now
      </button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title={`Buy ${title}`} description="Choose how to pay and receive the order" maxWidth="2xl" showCloseButton closeOnBackdropClick closeOnEscape>
        <div className="p-6 space-y-5">
          {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          <div className="flex items-center justify-between rounded-xl bg-cream/60 border border-pgreen/10 p-4">
            <div><p className="font-semibold text-gray-900">{title}</p><p className="text-sm text-gray-500">{formatVND(minAmount)} / item</p>{isPreorder && <p className="mt-1 text-xs font-semibold text-amber-700">Pre-order{deliveryDate ? ` · expected delivery ${new Date(deliveryDate).toLocaleDateString("vi-VN")}` : ""}</p>}</div>
            <div className="flex items-center gap-2"><button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} className="h-8 w-8 rounded-lg border border-gray-200">−</button><span className="w-8 text-center font-bold">{quantity}</span><button type="button" onClick={() => setQuantity((value) => Math.min(maxAllowed, value + 1))} className="h-8 w-8 rounded-lg border border-gray-200">+</button></div>
          </div>

          <div className="space-y-3"><p className="text-sm font-semibold text-gray-700">Delivery method</p><div className="grid gap-3 sm:grid-cols-2">{deliveryOptions.map((option) => <label key={option.id} className={`cursor-pointer rounded-xl border-2 p-3 ${shippingMethod === option.id ? "border-pgreen bg-pgreen/5" : "border-gray-200"}`}><input type="radio" className="sr-only" checked={shippingMethod === option.id} onChange={() => setShippingMethod(option.id)} /><span className="flex items-center gap-2 text-sm font-semibold text-gray-800">{isDigital ? <Mail size={15} /> : <Package size={15} />}{option.label}</span><span className="mt-1 block text-xs text-gray-500">{option.description}</span></label>)}</div></div>

          {isDigital ? <div><label className="mb-1.5 block text-sm font-semibold text-gray-700">Email for digital assets *</label><input type="email" value={guestEmail || savedEmail} onChange={(event) => setGuestEmail(event.target.value)} disabled={Boolean(savedEmail)} placeholder="you@example.com" className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm" /></div> : <div><label className="mb-1.5 block text-sm font-semibold text-gray-700">Shipping address *</label>{savedReady ? <p className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm">{savedReady}</p> : <StructuredAddressForm onValue={(value) => setShippingAddress(value.line)} />}{savedAddress && !savedReady ? <p className="mt-2 text-xs text-amber-700">Saved address is not in ward/commune and province/city form. Please choose it again.</p> : null}{!savedEmail && <input type="email" value={guestEmail} onChange={(event) => setGuestEmail(event.target.value)} placeholder="Confirmation email" className="mt-3 w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm" />}</div>}

          <div className="grid gap-3 sm:grid-cols-2"><label className={`cursor-pointer rounded-xl border-2 p-3 ${paymentMethod === "ONLINE" ? "border-pgreen bg-pgreen/5" : "border-gray-200"}`}><input type="radio" className="sr-only" checked={paymentMethod === "ONLINE"} onChange={() => setPaymentMethod("ONLINE")} /><span className="flex items-center gap-2 text-sm font-semibold"><CreditCard size={15} /> Pay online</span><span className="mt-1 block text-xs text-gray-500">Wallet, bank, or card via hosted checkout</span></label><label className={`cursor-pointer rounded-xl border-2 p-3 ${paymentMethod === "COD" ? "border-amber-500 bg-amber-50" : "border-gray-200"}`}><input type="radio" className="sr-only" checked={paymentMethod === "COD"} onChange={() => setPaymentMethod("COD")} disabled={isDigital || (!isPreorder && availability !== "AVAILABLE")} /><span className="text-sm font-semibold">Pay on delivery</span><span className="mt-1 block text-xs text-gray-500">{isPreorder ? `Pay a ${codDepositPercent}% deposit (${formatVND(codDeposit)}) now; the rest is due on delivery` : "Only for in-stock physical products"}</span></label></div>

          <div className="space-y-2 border-t border-gray-100 pt-4"><div className="flex items-center justify-between"><span className="text-sm text-gray-600">Order total</span><strong className="text-xl text-pgreen">{formatVND(total)}</strong></div>{isPreorder && <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">{paymentMethod === "COD" ? `Deposit ${codDepositPercent}%: ${formatVND(codDeposit)} · ${formatVND(Math.max(0, total - codDeposit))} due on delivery` : `Pay 100% online · if you cancel, ${onlineDepositPercent}% (${formatVND(Math.round(orderValue * onlineDepositPercent / 100))}) is kept`}</div>}</div>
          <button type="button" onClick={submit} disabled={loading || status === "loading" || stock === 0} className="w-full rounded-full bg-pgreen py-3.5 font-bold text-white hover:bg-emerald-600 disabled:opacity-50">{loading ? "Creating order..." : paymentMethod === "COD" ? "Order with COD" : isPreorder ? "Pre-order and pay" : "Continue to payment"}</button>
        </div>
      </Modal>
    </>
  );
}
