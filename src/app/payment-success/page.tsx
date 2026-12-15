"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Copy, Home, Search, PackageOpen, FileCheck } from "lucide-react";
import Link from "next/link";
import { formatVND } from "@/lib/utils";
import PledgeCelebration from "@/components/campaign/PledgeCelebration";

type LookupPayload = {
  pledgeId?: string;
  rewardId?: string | null;
  transactionId?: string;
  certificateCode?: string | null;
  documentKind?: string | null;
  amount?: number | string;
  lineCount?: number;
  status?: string;
  displayName?: string;
  isAnonymous?: boolean;
  campaign?: { title?: string } | null;
};

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const paymentId = searchParams.get("ref") || searchParams.get("transactionId") || searchParams.get("orderCode") || searchParams.get("code");
  const isCodOrder = searchParams.get("status") === "cod";
  const [data, setData] = useState<LookupPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [celebrate, setCelebrate] = useState(searchParams.get("status") === "success");

  useEffect(() => {
    if (searchParams.get("status") !== "success") return;
    window.dispatchEvent(new CustomEvent("tute-notification", {
      detail: { title: "Pledge successful", message: "Your pledge went through." },
    }));
    const timers = [400, 1200].map((delay) => window.setTimeout(() => {
      window.dispatchEvent(new Event("tute-notifications-refresh"));
    }, delay));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [searchParams]);

  useEffect(() => {
    if (paymentId) {
      fetch(`/api/lookup?transactionId=${encodeURIComponent(paymentId)}`)
        .then((res) => res.json())
        .then((resData) => {
          setData(resData.transaction || resData.payment || resData);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [paymentId]);

  const copyToClipboard = () => {
    if (paymentId) {
      navigator.clipboard.writeText(paymentId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading && !celebrate) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6">
        <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-green-200 border-t-pgreen" />
        <p className="font-bold text-gray-500">Verifying transaction...</p>
      </div>
    );
  }

  const isNoGift = Boolean(data && !data.rewardId);
  const isPending = !data?.status || data.status === "PENDING";
  const certificateHref = data?.certificateCode ? `/chung-tu/${data.certificateCode}` : null;
  const warehouseHref = data?.pledgeId
    ? `/purchases?item=${encodeURIComponent(data.pledgeId)}`
    : paymentId
      ? `/purchases?item=${encodeURIComponent(paymentId)}`
      : "/purchases";

  const title = isCodOrder
    ? "Order recorded!"
    : certificateHref
      ? "Support certificate issued"
      : isNoGift && isPending
        ? "Contribution recorded"
        : isPending
          ? "Transfer order recorded"
          : "Payment successful!";

  const description = isCodOrder
    ? "The cash-on-delivery order is recorded. The creator will contact you and deliver the product using the details you provided."
    : certificateHref
      ? `Certificate ${data?.certificateCode} is in your Library. You can view, print, or save it.`
      : isNoGift
        ? "This is a no-reward contribution. A TT-UH certificate will be issued and emailed after the marketplace reconciles the payment into the escrow account."
        : isPending
          ? "The order is waiting for money in the escrow account. The receipt or digital asset goes to your Library after reconciliation."
          : "The digital product has been added to your Library.";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cream p-6 pt-safe">
      {celebrate && searchParams.get("status") === "success" ? (
        <PledgeCelebration
          amountLabel={data?.amount ? formatVND(Number(data.amount)) : "Pledge successful"}
          campaignTitle={data?.campaign?.title}
          backerName={data?.displayName}
          isAnonymous={Boolean(data?.isAnonymous)}
          onClose={() => setCelebrate(false)}
        />
      ) : null}
      {loading ? (
        <div className="flex flex-col items-center">
          <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-green-200 border-t-pgreen" />
          <p className="font-bold text-gray-500">Checking the payment...</p>
        </div>
      ) : (
      <div className="relative w-full max-w-md overflow-hidden rounded-6xl bg-white p-10 text-center shadow-xl">
        <div className="absolute left-0 top-0 h-2 w-full" style={{ background: "linear-gradient(135deg, var(--app-pgreen, #2E8B57), var(--app-fgreen, #6BCB77))" }} />
        <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-green-100 text-pgreen">
          {certificateHref || isNoGift ? <FileCheck size={48} strokeWidth={2.5} /> : <CheckCircle2 size={48} strokeWidth={2.5} />}
        </div>
        <h1 className="mb-2 font-display text-3xl font-bold text-dblue">{title}</h1>
        <p className="mb-8 px-4 text-sm leading-relaxed text-gray-500">{description}</p>
        {data?.campaign?.title ? (
          <p className="mb-6 text-sm font-semibold text-dblue">{data.campaign.title}</p>
        ) : null}
        {data?.lineCount && data.lineCount > 1 ? (
          <p className="mb-6 text-xs font-semibold text-gray-500">Includes {data.lineCount} products, paid in one checkout.</p>
        ) : null}
        <div className="mb-8 rounded-4xl border border-gray-100 bg-cream/60 p-6 text-left">
          <div className="mb-4 flex justify-between border-b border-gray-200 pb-3">
            <span className="text-xs font-bold uppercase text-gray-400">Amount</span>
            <span className="text-lg font-black text-pgreen">{formatVND(Number(data?.amount || 0))}</span>
          </div>
          <div className="space-y-4">
            <div>
              <div className="mb-1 text-[0.625rem] font-bold uppercase text-gray-400">Payment ID</div>
              <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3">
                <code className="mr-2 truncate font-mono text-xs font-bold text-gray-600">{paymentId}</code>
                <button onClick={copyToClipboard} className="text-pgreen">{copied ? <span className="text-[0.625rem] font-black">Copied</span> : <Copy size={16} />}</button>
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3">
          {certificateHref ? (
            <Link href={certificateHref} data-btn-type="gradient" className="flex h-14 items-center justify-center gap-2 rounded-2xl text-sm font-black text-white" style={{ background: "var(--app-btn-gradient-bg, linear-gradient(135deg, var(--app-pgreen, #2E8B57), var(--app-fgreen, #6BCB77)))" }}>
              <FileCheck size={16} /> View certificate
            </Link>
          ) : null}
          {!isCodOrder && (
            <Link href={warehouseHref} data-btn-type="gradient" className={`flex h-14 items-center justify-center gap-2 rounded-2xl text-sm font-black ${
              certificateHref ? "border-2 border-pgreen bg-white text-pgreen" : "text-white"
            }`} style={certificateHref ? undefined : { background: "var(--app-btn-gradient-bg, linear-gradient(135deg, var(--app-pgreen, #2E8B57), var(--app-fgreen, #6BCB77)))" }}>
              <PackageOpen size={16} /> Open library
            </Link>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Link href="/" className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-dblue text-xs font-black text-white"><Home size={16} /> Home</Link>
            <Link href={`/lookup?code=${paymentId}`} className="flex h-14 items-center justify-center gap-2 rounded-2xl border-2 border-pgreen bg-white text-xs font-black text-pgreen"><Search size={16} /> Lookup</Link>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <PaymentSuccessContent />
    </Suspense>
  );
}
