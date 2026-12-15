import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fulfillmentLabel } from "@/lib/order-fulfillment";
import { formatVND } from "@/lib/utils";
import { isAdminActor } from "@/lib/payment/simulate-checkout";
import ShipmentActions from "@/components/orders/ShipmentActions";
import GhnShipmentActions from "@/components/orders/GhnShipmentActions";
import RefundActions from "@/components/orders/RefundActions";
import OrderTrackingSection from "@/components/orders/OrderTrackingSection";
import { generateTrackingData } from "@/lib/shipping-tracker";
import { getConfiguredBrandName } from "@/lib/brand-config";
import { getGoongMaptilesKey, isSimulationMode } from "@/lib/platform-settings";
import { geocodeAddress } from "@/lib/goong";
import { loadRefundEvidence } from "@/lib/payment/refund-evidence";
import { loadRefundAccount, loadRefundTipChoice } from "@/lib/payment/refund-account";
import { refundableAmount, settledRefundAmount, tipRefund } from "@/lib/payment/refund-amount";
import { refundTransferContent } from "@/lib/banks";
import { Package, Clock, CheckCircle2, ChevronRight } from "lucide-react";

const STEPS = [
  { id: "PLACED", label: "Order placed" },
  { id: "PROCESSING", label: "Preparing" },
  { id: "SHIPPED", label: "In transit" },
  { id: "DELIVERED", label: "Received" },
] as const;

const FAIL_STEPS = [
  { id: "PLACED", label: "Order placed" },
  { id: "PROCESSING", label: "Preparing" },
  { id: "SHIPPED", label: "In transit" },
  { id: "RETURNING", label: "Returning" },
] as const;

function stepIndex(status: string) {
  if (status === "DELIVERED") return 3;
  if (status === "SHIPPED") return 2;
  if (status === "DELIVERY_FAILED" || status === "RETURNED") return 3;
  if (status === "PROCESSING" || status === "AWAITING_PAYMENT") return 1;
  return 0;
}

export default async function OrderPage({ params }: { params: Promise<{ pledgeId: string }> }) {
  const session = await auth();
  const user = session?.user as { id?: string; name?: string; role?: string; isAdmin?: boolean } | undefined;
  if (!user?.id) redirect("/auth/login?callbackUrl=/don-hang");
  const { pledgeId } = await params;
  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
    include: {
      rewards: { select: { title: true } },
      campaigns: { select: { title: true, creatorId: true, slug: true } },
      donation_certificate: { select: { code: true, documentKind: true } },
      backer_invoices: { select: { invoiceNumber: true } },
    },
  });
  if (!pledge) notFound();
  const admin = isAdminActor(user);
  const creator = pledge.campaigns?.creatorId === user.id;
  if (!admin && !creator && pledge.userId !== user.id) notFound();

  const siblings = pledge.checkoutGroupId
    ? await prisma.pledges.findMany({
      where: { checkoutGroupId: pledge.checkoutGroupId },
      select: { id: true, fulfillmentType: true, rewards: { select: { title: true } } },
      orderBy: { createdAt: "asc" },
    })
    : [];
  const current = stepIndex(pledge.fulfillmentStatus);
  const simulated = pledge.transactionId.startsWith("SIM-") || pledge.transactionId.startsWith("SIM:");
  const codCollected = pledge.isCashOnDelivery && pledge.fulfillmentStatus === "DELIVERED";
  const simulationModeOn = await isSimulationMode();
  const canSimulate = admin && (simulated || simulationModeOn);

  const evidence = await loadRefundEvidence(pledge.id);
  const payoutAccount = await loadRefundAccount(pledge.id);
  const tipDue = tipRefund(pledge);
  const tipRequested = await loadRefundTipChoice(pledge.id);
  const storedRefund = Number(pledge.refundAmount) || 0;
  const settledRefund = settledRefundAmount(pledge);
  // A finished refund already stores the tip inside refundAmount; an open one only stores the
  // goods (+ shipping) part, so the tip the backer asked for is added on top for display.
  const refundDue = Math.round(
    pledge.refundStatus === "COMPLETED"
      ? storedRefund
      : (settledRefund ?? refundableAmount(pledge)) + (tipRequested ? tipDue : 0),
  );
  const failureReason = pledge.deliveryFailureReason || pledge.returnReason || null;
  const creatorAddress = pledge.campaigns?.creatorId
    ? await prisma.user_addresses.findFirst({
        where: { userId: pledge.campaigns.creatorId },
        orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
        select: { line: true },
      })
    : null;

  const [goongMaptilesKey, geocodedDest, geocodedOrigin, brandName] = await Promise.all([
    getGoongMaptilesKey(),
    pledge.shippingAddress ? geocodeAddress(pledge.shippingAddress) : Promise.resolve(null),
    creatorAddress?.line ? geocodeAddress(creatorAddress.line) : Promise.resolve(null),
    getConfiguredBrandName(),
  ]);
  const trackingData = generateTrackingData({
    pledgeId: pledge.id,
    trackingNumber: pledge.trackingNumber,
    shippingProvider: pledge.shippingProvider,
    shippingAddress: pledge.shippingAddress,
    recipientName: pledge.displayName || user?.name || "Recipient",
    fulfillmentStatus: pledge.fulfillmentStatus,
    createdAt: pledge.createdAt,
    handedToCarrierAt: pledge.handedToCarrierAt,
    receivedAt: pledge.receivedAt,
    failureReason,
    destinationCoords: geocodedDest ? [geocodedDest.lat, geocodedDest.lng] : null,
    originCoords: geocodedOrigin ? [geocodedOrigin.lat, geocodedOrigin.lng] : null,
    originLabel: creatorAddress?.line || null,
    brandName,
  });

  const isFailedOrReturned = pledge.fulfillmentStatus === "DELIVERY_FAILED" || pledge.fulfillmentStatus === "RETURNED";
  const stepsToShow = isFailedOrReturned ? FAIL_STEPS : STEPS;

  return (
    <main className="min-h-screen bg-slate-50/70 py-14 px-4 sm:px-6 text-slate-800">
      <div className="mx-auto max-w-2xl rounded-5xl bg-white p-6 sm:p-9 border border-slate-100 shadow-soft">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-emerald-100/80 text-emerald-700 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">Reward order</span>
            <Link href="/don-hang" className="text-xs font-semibold text-slate-500 hover:text-emerald-700">
              All orders
            </Link>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
            pledge.fulfillmentStatus === "DELIVERED"
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : pledge.fulfillmentStatus === "SHIPPED"
              ? "bg-blue-50 text-blue-700 border border-blue-200"
              : pledge.fulfillmentStatus === "DELIVERY_FAILED" || pledge.fulfillmentStatus === "RETURNED"
              ? "bg-amber-50 text-amber-800 border border-amber-300"
              : "bg-amber-50 text-amber-700 border border-amber-200"
          }`}>
            {fulfillmentLabel(pledge.fulfillmentStatus)}
          </span>
        </div>

        <div className="mt-5 space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {pledge.rewards?.title || "Campaign reward"}
          </h1>
          {pledge.campaigns?.title ? (
            <p className="text-sm text-slate-500 font-medium">
              Campaign: <span className="text-slate-700 font-semibold">{pledge.campaigns.title}</span>
            </p>
          ) : null}
          <p className="pt-2 text-2xl font-black text-emerald-700">
            {formatVND(Number(pledge.amount))}
          </p>
        </div>

        {/* Shipping route map and tracking */}
        <OrderTrackingSection trackingData={trackingData} goongMaptilesKey={goongMaptilesKey} />

        {/* Four-step progress */}
        <div className="mt-8">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            Order progress
          </h3>
          <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {stepsToShow.map((step, index) => {
              const done = index <= current;
              const isCurrentStep = index === current;
              const isReturnStep = isFailedOrReturned && index === 3;
              return (
                <li
                  key={step.id}
                  className={`rounded-2xl px-3 py-3 text-center transition flex flex-col items-center justify-center gap-1 border ${
                    isReturnStep
                      ? "bg-amber-50 border-amber-300 text-amber-900 font-bold shadow-sm"
                      : isCurrentStep
                      ? "bg-emerald-50 border-emerald-300 text-emerald-900 font-bold shadow-sm"
                      : done
                      ? "bg-emerald-50/50 border-emerald-100 text-emerald-800 font-semibold"
                      : "bg-slate-50/80 border-slate-100 text-slate-400"
                  }`}
                >
                  <div className="flex items-center gap-1">
                    {done ? (
                      <CheckCircle2 className={`w-3.5 h-3.5 ${isReturnStep ? "text-amber-600" : "text-emerald-600"}`} />
                    ) : (
                      <span className="w-3.5 h-3.5 rounded-full border border-slate-300 flex items-center justify-center text-[0.5625rem] font-bold">
                        {index + 1}
                      </span>
                    )}
                    <span className="text-xs">{step.label}</span>
                  </div>
                </li>
              );
            })}
          </ol>
          {isFailedOrReturned && failureReason && (
            <p className="mt-3 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
              <strong>Reason:</strong> {failureReason}
            </p>
          )}
        </div>

        {/* Order details */}
        <dl className="mt-8 divide-y divide-slate-100 rounded-2xl bg-slate-50/50 p-4 border border-slate-100 text-sm">
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-slate-500">Tracking number</dt>
            <dd className="font-mono font-bold text-slate-900">{pledge.trackingNumber || "Tracking code not issued"}</dd>
          </div>
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-slate-500">Carrier</dt>
            <dd className="font-bold text-slate-900">{pledge.shippingProvider || "Arranging shipment"}</dd>
          </div>
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-slate-500">Payment</dt>
            <dd className="text-right font-bold text-slate-900">
              {pledge.isCashOnDelivery
                ? (codCollected ? "Collected on delivery" : "Collect on delivery")
                : "Transferred to the escrow account"}
            </dd>
          </div>
          {pledge.shippingAddress && (
            <div className="py-2.5">
              <dt className="text-slate-500 mb-1">Shipping address</dt>
              <dd className="font-medium text-slate-800 bg-white p-2.5 rounded-xl border border-slate-200/70">
                {pledge.shippingAddress}
              </dd>
            </div>
          )}
        </dl>

        {/* Receipt and invoice actions */}
        <div className="mt-6 flex flex-wrap gap-2.5 text-xs font-bold">
          {pledge.backer_invoices?.invoiceNumber ? (
            <Link
              className="rounded-full bg-emerald-100 text-emerald-800 hover:bg-emerald-200 transition px-4 py-2"
              href={`/hoa-don/${encodeURIComponent(pledge.backer_invoices.invoiceNumber)}`}
            >
              View invoice
            </Link>
          ) : (
            <span className="text-xs text-slate-400 py-2">
              The invoice is issued after delivery is complete.
            </span>
          )}
          {pledge.donation_certificate && (
            <Link
              className="rounded-full border border-slate-200 text-slate-700 hover:bg-slate-50 transition px-4 py-2"
              href={`/chung-tu/${pledge.donation_certificate.code}`}
            >
              View receipt
            </Link>
          )}
          <Link
            className="rounded-full border border-slate-200 text-slate-700 hover:bg-slate-50 transition px-4 py-2"
            href="/purchases"
          >
            Digital library
          </Link>
        </div>

        {/* Other lines in this cart, if any */}
        {siblings.length > 1 && (
          <div className="mt-8 pt-6 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Items in the same cart</p>
            <ul className="space-y-2 text-sm">
              {siblings.map((line) => (
                <li key={line.id}>
                  <Link href={`/don-hang/${line.id}`} className="font-semibold text-emerald-700 hover:underline flex items-center justify-between p-2 rounded-xl hover:bg-slate-50">
                    <span>{line.rewards?.title || "Order line"}</span>
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      {line.fulfillmentType === "PHYSICAL" ? "Physical reward" : "Digital reward"}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {canSimulate && (
          <div className="mt-6 pt-6 border-t border-slate-100 space-y-4">
            <GhnShipmentActions
              pledgeId={pledge.id}
              trackingNumber={pledge.trackingNumber}
              provider={pledge.shippingProvider}
              recipientName={pledge.displayName}
              phone={pledge.phoneNumber}
              address={pledge.shippingAddress}
            />
            <ShipmentActions
              pledgeId={pledge.id}
              status={pledge.fulfillmentStatus}
              currentCarrier={pledge.shippingProvider}
              currentTrackingNumber={pledge.trackingNumber}
            />
          </div>
        )}

        {(admin || pledge.userId === user.id) && (pledge.status === "SUCCESS" || pledge.status === "REFUNDED") && (
          <RefundActions
            pledgeId={pledge.id}
            refundStatus={pledge.refundStatus}
            note={pledge.cancellationReason}
            evidence={evidence}
            payoutAccount={payoutAccount}
            amount={refundDue}
            tipRefund={tipDue}
            tipRequested={tipRequested}
            refundContent={refundTransferContent(pledge.id)}
            isOwner={pledge.userId === user.id}
            isAdmin={admin}
            canSimulate={canSimulate}
          />
        )}
      </div>
    </main>
  );
}
