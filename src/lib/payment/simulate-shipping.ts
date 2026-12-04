import { Decimal } from "@prisma/client/runtime/library";
import { prisma } from "@/lib/prisma";
import { createBackerInvoice } from "@/lib/invoice-generator";
import { onPledgeSuccess } from "@/lib/tax/on-pledge-success";
import { isSimulationMode } from "@/lib/platform-settings";

function isSimulatedPledge(transactionId: string) {
  return transactionId.startsWith("SIM-") || transactionId.startsWith("SIM:");
}

export function generateCarrierTrackingNumber(carrier = "GHTK"): string {
  const c = carrier.toLowerCase();
  const randNum = Math.floor(100000 + Math.random() * 900000);
  if (c.includes("viettel")) return `VTP${randNum}VN`;
  if (c.includes("nhanh") || c.includes("ghn")) return `GHN${randNum}VN`;
  if (c.includes("shopee") || c.includes("spx")) return `SPXVN${randNum}`;
  if (c.includes("j&t") || c.includes("jt")) return `JNT${randNum}`;
  return `GHTK${randNum}`;
}

export interface SimulateShipmentOptions {
  targetStatus?: "SHIPPED" | "DELIVERED" | "DELIVERY_FAILED" | "RETURNED";
  carrier?: string;
  trackingNumber?: string;
  failureReason?: string;
}

export async function advanceSimulatedShipment(pledgeId: string, options?: SimulateShipmentOptions) {
  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
    include: { rewards: true },
  });
  if (!pledge) return { ok: false as const, error: "Order not found" };

  // A refunded or failed order has no parcel left to move; simulating a shipment on it would
  // leave the order "shipped" while the money is already back with the backer.
  if (pledge.status === "REFUNDED" || pledge.status === "FAILED") {
    return { ok: false as const, error: "Đơn đã hoàn tiền hoặc đã hủy nên không giả lập giao hàng được." };
  }

  const simulationModeOn = await isSimulationMode();
  const isPledgeSim = isSimulatedPledge(pledge.transactionId);

  // Allow simulation when the order code starts with SIM- or the admin has turned on site-wide simulation
  if (!simulationModeOn && !isPledgeSim) {
    return { ok: false as const, error: "Simulation mode is off. Please turn on Simulation mode in Admin system management." };
  }

  if (pledge.fulfillmentType !== "PHYSICAL") {
    return { ok: false as const, error: "This order is not a physical product" };
  }

  const carrierName = options?.carrier || pledge.shippingProvider || "Giao Hàng Tiết Kiệm (GHTK)";
  const now = new Date();

  // Target status: if targetStatus is omitted, advance to the next step
  let nextStatus: "SHIPPED" | "DELIVERED" | "DELIVERY_FAILED" | "RETURNED" = options?.targetStatus || "SHIPPED";
  if (!options?.targetStatus) {
    if (pledge.fulfillmentStatus === "PROCESSING" || pledge.fulfillmentStatus === "AWAITING_PAYMENT" || pledge.fulfillmentStatus === "NOT_APPLICABLE") {
      nextStatus = "SHIPPED";
    } else if (pledge.fulfillmentStatus === "SHIPPED") {
      nextStatus = "DELIVERED";
    } else {
      nextStatus = "DELIVERED";
    }
  }

  // 1. Move to "In transit" (SHIPPED)
  if (nextStatus === "SHIPPED") {
    const trackingNumber = options?.trackingNumber?.trim()
      || pledge.trackingNumber
      || generateCarrierTrackingNumber(carrierName);

    await prisma.pledges.update({
      where: { id: pledge.id },
      data: {
        fulfillmentStatus: "SHIPPED",
        shippingProvider: carrierName,
        trackingNumber,
        handedToCarrierAt: pledge.handedToCarrierAt || now,
        updatedAt: now,
      },
    });

    return {
      ok: true as const,
      status: "SHIPPED" as const,
      trackingNumber,
      carrier: carrierName,
      message: `Simulated: the courier accepted the parcel and it left the transit warehouse (${carrierName} — code: ${trackingNumber})`,
    };
  }

  // 2. Move to "Delivered" (DELIVERED)
  if (nextStatus === "DELIVERED") {
    const paid = pledge.isCashOnDelivery
      ? Number(pledge.orderTotalAmount || pledge.amount)
      : Math.max(Number(pledge.paidAmount), Number(pledge.amount));

    const trackingNumber = options?.trackingNumber?.trim()
      || pledge.trackingNumber
      || generateCarrierTrackingNumber(carrierName);

    await prisma.pledges.update({
      where: { id: pledge.id },
      data: {
        fulfillmentStatus: "DELIVERED",
        shippingProvider: carrierName,
        trackingNumber,
        receivedAt: now,
        paidAmount: new Decimal(paid),
        remainingAmount: new Decimal(0),
        accountingAmount: new Decimal(Number(pledge.amount)),
        updatedAt: now,
      },
    });

    try {
      await onPledgeSuccess(pledge.id);
    } catch (error) {
      console.error("[SIM SHIP] document", error instanceof Error ? error.message : "unknown");
    }
    try {
      await createBackerInvoice(pledge.id);
    } catch (error) {
      console.error("[SIM SHIP] invoice", error instanceof Error ? error.message : "unknown");
    }

    return {
      ok: true as const,
      status: "DELIVERED" as const,
      trackingNumber,
      carrier: carrierName,
      message: "Simulated delivery completed to the recipient",
    };
  }

  // 3. Move to "Delivery failed" (DELIVERY_FAILED)
  if (nextStatus === "DELIVERY_FAILED") {
    const failureReason = options?.failureReason || "The courier called 3 times, but the recipient did not answer";
    await prisma.pledges.update({
      where: { id: pledge.id },
      data: {
        fulfillmentStatus: "DELIVERY_FAILED",
        deliveryFailureReason: failureReason,
        updatedAt: now,
      },
    });

    // Restore stock if it is still reserved
    if (pledge.stockReserved && pledge.rewardId) {
      await prisma.rewards.update({
        where: { id: pledge.rewardId },
        data: { stock: { increment: pledge.quantity }, updatedAt: now },
      });
      await prisma.pledges.update({
        where: { id: pledge.id },
        data: { stockReserved: false },
      });
    }

    return {
      ok: true as const,
      status: "DELIVERY_FAILED" as const,
      trackingNumber: pledge.trackingNumber,
      carrier: carrierName,
      message: `Simulated delivery failure: ${failureReason}`,
    };
  }

  // 4. Move to "Returned" (RETURNED)
  if (nextStatus === "RETURNED") {
    const returnReason = options?.failureReason || "The post office is returning it to the sender's warehouse because the storage period expired";
    await prisma.pledges.update({
      where: { id: pledge.id },
      data: {
        fulfillmentStatus: "RETURNED",
        returnReason,
        updatedAt: now,
      },
    });

    if (pledge.stockReserved && pledge.rewardId) {
      await prisma.rewards.update({
        where: { id: pledge.rewardId },
        data: { stock: { increment: pledge.quantity }, updatedAt: now },
      });
      await prisma.pledges.update({
        where: { id: pledge.id },
        data: { stockReserved: false },
      });
    }

    return {
      ok: true as const,
      status: "RETURNED" as const,
      trackingNumber: pledge.trackingNumber,
      carrier: carrierName,
      message: `Simulated return of the parcel to the sender warehouse: ${returnReason}`,
    };
  }

  return { ok: false as const, error: "Invalid simulation status" };
}
