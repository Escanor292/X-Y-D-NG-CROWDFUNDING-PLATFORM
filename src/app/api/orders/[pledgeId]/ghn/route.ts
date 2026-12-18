import { NextResponse } from "next/server";
import { Decimal } from "@prisma/client/runtime/library";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isAdminActor } from "@/lib/payment/simulate-checkout";
import { createBackerInvoice } from "@/lib/invoice-generator";
import { onPledgeSuccess } from "@/lib/tax/on-pledge-success";
import { GhnApiError, cancelGhnOrder, createGhnOrder, getGhnOrderDetail, mapGhnStatus } from "@/lib/shipping/ghn-api";

const GHN_PROVIDER = "Giao Hàng Nhanh (GHN)";

function fail(error: unknown) {
  const status = error instanceof GhnApiError ? error.status : 500;
  return NextResponse.json(
    { error: error instanceof Error ? error.message : "GHN không xử lý được yêu cầu." },
    { status },
  );
}

/** Tạo vận đơn GHN thật cho một đơn quà tặng. */
export async function POST(request: Request, context: { params: Promise<{ pledgeId: string }> }) {
  const session = await auth();
  if (!session?.user || !isAdminActor(session.user)) {
    return NextResponse.json({ error: "Only admins can create a GHN shipment" }, { status: 403 });
  }

  const { pledgeId } = await context.params;
  const body = (await request.json().catch(() => ({}))) as {
    toDistrictId?: number;
    toWardCode?: string;
    weightGrams?: number;
    note?: string;
  };

  const pledge = await prisma.pledges.findUnique({ where: { id: pledgeId } });
  if (!pledge) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (pledge.fulfillmentType !== "PHYSICAL") {
    return NextResponse.json({ error: "Đơn này là quà tặng số, không cần vận đơn." }, { status: 400 });
  }
  if (pledge.status === "REFUNDED" || pledge.status === "FAILED") {
    return NextResponse.json({ error: "Đơn đã hoàn tiền hoặc đã huỷ nên không tạo vận đơn được." }, { status: 400 });
  }
  if (!pledge.phoneNumber || !pledge.shippingAddress) {
    return NextResponse.json(
      { error: "Đơn thiếu số điện thoại hoặc địa chỉ nhận hàng." },
      { status: 400 },
    );
  }
  if (pledge.trackingNumber) {
    return NextResponse.json(
      { error: `Đơn đã có mã vận đơn ${pledge.trackingNumber}.` },
      { status: 400 },
    );
  }

  const toDistrictId = Number(body.toDistrictId) || 0;
  const toWardCode = String(body.toWardCode || "").trim();
  if (toDistrictId <= 0 || !toWardCode) {
    return NextResponse.json({ error: "Chọn quận/huyện và phường/xã nhận hàng theo GHN." }, { status: 400 });
  }

  try {
    const created = await createGhnOrder({
      toName: pledge.displayName || "Người nhận",
      toPhone: pledge.phoneNumber,
      toAddress: pledge.shippingAddress,
      toDistrictId,
      toWardCode,
      weightGrams: Number(body.weightGrams) || undefined,
      note: body.note,
      codAmount: pledge.isCashOnDelivery ? Number(pledge.orderTotalAmount || pledge.amount) : 0,
    });

    const now = new Date();
    await prisma.pledges.update({
      where: { id: pledge.id },
      data: {
        shippingProvider: GHN_PROVIDER,
        trackingNumber: created.orderCode,
        handedToCarrierAt: pledge.handedToCarrierAt || now,
        updatedAt: now,
      },
    });

    return NextResponse.json({
      success: true,
      orderCode: created.orderCode,
      totalFee: created.totalFee,
      expectedDeliveryTime: created.expectedDeliveryTime,
      message: `Đã tạo vận đơn GHN ${created.orderCode}.`,
    });
  } catch (error) {
    return fail(error);
  }
}

/** Huỷ vận đơn GHN để không bị tính phí. Chỉ admin được phép. */
export async function DELETE(_request: Request, context: { params: Promise<{ pledgeId: string }> }) {
  const session = await auth();
  if (!session?.user || !isAdminActor(session.user)) {
    return NextResponse.json({ error: "Only admins can cancel a GHN shipment" }, { status: 403 });
  }

  const { pledgeId } = await context.params;
  const pledge = await prisma.pledges.findUnique({ where: { id: pledgeId } });
  if (!pledge) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const orderCode = (pledge.trackingNumber || "").trim();
  if (!orderCode) {
    return NextResponse.json({ error: "Đơn chưa có mã vận đơn GHN để huỷ." }, { status: 400 });
  }
  if (pledge.fulfillmentStatus === "DELIVERED") {
    return NextResponse.json({ error: "Đơn đã giao không huỷ được." }, { status: 400 });
  }

  try {
    const result = await cancelGhnOrder(orderCode);
    await prisma.pledges.update({
      where: { id: pledge.id },
      data: {
        trackingNumber: null,
        shippingProvider: null,
        handedToCarrierAt: null,
        updatedAt: new Date(),
      },
    });
    return NextResponse.json({
      success: true,
      message: result.message || `Đã huỷ vận đơn GHN ${orderCode}.`,
    });
  } catch (error) {
    return fail(error);
  }
}

/** Đồng bộ trạng thái GHN: cập nhật đơn và trả về các mốc hành trình thật. */
export async function PATCH(_request: Request, context: { params: Promise<{ pledgeId: string }> }) {
  const session = await auth();
  if (!session?.user || !isAdminActor(session.user)) {
    return NextResponse.json({ error: "Only admins can sync a GHN shipment" }, { status: 403 });
  }

  const { pledgeId } = await context.params;
  const pledge = await prisma.pledges.findUnique({ where: { id: pledgeId } });
  if (!pledge) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const orderCode = (pledge.trackingNumber || "").trim();
  if (!orderCode) {
    return NextResponse.json({ error: "Đơn chưa có mã vận đơn GHN để đồng bộ." }, { status: 400 });
  }

  try {
    const detail = await getGhnOrderDetail(orderCode);
    const nextStatus = mapGhnStatus(detail.status);
    const now = new Date();

    if (nextStatus && nextStatus !== pledge.fulfillmentStatus) {
      if (nextStatus === "DELIVERED") {
        const paid = pledge.isCashOnDelivery
          ? Number(pledge.orderTotalAmount || pledge.amount)
          : Math.max(Number(pledge.paidAmount), Number(pledge.amount));

        await prisma.pledges.update({
          where: { id: pledge.id },
          data: {
            fulfillmentStatus: "DELIVERED",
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
          console.error("[GHN SYNC] document", error instanceof Error ? error.message : "unknown");
        }
        try {
          await createBackerInvoice(pledge.id);
        } catch (error) {
          console.error("[GHN SYNC] invoice", error instanceof Error ? error.message : "unknown");
        }
      } else if (nextStatus === "DELIVERY_FAILED" || nextStatus === "RETURNED") {
        await prisma.pledges.update({
          where: { id: pledge.id },
          data: {
            fulfillmentStatus: nextStatus,
            ...(nextStatus === "DELIVERY_FAILED"
              ? { deliveryFailureReason: `GHN: ${detail.statusLabel}` }
              : { returnReason: `GHN: ${detail.statusLabel}` }),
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
      } else {
        await prisma.pledges.update({
          where: { id: pledge.id },
          data: { fulfillmentStatus: nextStatus, updatedAt: now },
        });
      }
    }

    return NextResponse.json({
      success: true,
      status: nextStatus || pledge.fulfillmentStatus,
      carrierStatus: detail.status,
      carrierStatusLabel: detail.statusLabel,
      expectedDeliveryTime: detail.expectedDeliveryTime,
      logs: detail.logs,
      message: `GHN: ${detail.statusLabel}`,
    });
  } catch (error) {
    return fail(error);
  }
}
