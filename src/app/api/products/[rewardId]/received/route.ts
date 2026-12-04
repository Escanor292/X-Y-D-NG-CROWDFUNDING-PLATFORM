import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasOpenRewardReport, releaseHeldReward } from "@/lib/payment/release-reward";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ rewardId: string }> },
) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Please log in to confirm" }, { status: 401 });
    }

    const { rewardId } = await context.params;
    const pledge = await prisma.pledges.findFirst({
      where: { rewardId, userId, status: "SUCCESS" },
      select: { id: true, receivedAt: true, fulfillmentStatus: true },
      orderBy: { createdAt: "desc" },
    });

    if (!pledge) {
      return NextResponse.json({ error: "No valid order for this product" }, { status: 403 });
    }

    if (["RETURN_REQUESTED", "RETURNED", "CANCELED", "DELIVERY_FAILED"].includes(pledge.fulfillmentStatus)) {
      return NextResponse.json({ error: "This order is in dispute or already closed, so delivery cannot be confirmed" }, { status: 409 });
    }

    if (await hasOpenRewardReport(pledge.id)) {
      return NextResponse.json({ error: "This order has a report. An admin will handle it." }, { status: 409 });
    }

    const receivedAt = new Date();
    await prisma.pledges.update({
      where: { id: pledge.id },
      data: { receivedAt, fulfillmentStatus: "DELIVERED", updatedAt: receivedAt },
    });
    await releaseHeldReward(pledge.id, receivedAt);

    return NextResponse.json({ receivedAt });
  } catch (error) {
    console.error("[PRODUCT_RECEIVED_POST_ERROR]", error);
    return NextResponse.json({ error: "Could not confirm receipt" }, { status: 500 });
  }
}
