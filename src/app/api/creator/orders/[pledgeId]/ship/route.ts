import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { isAdminActor } from "@/lib/payment/simulate-checkout";
import { isCreatorPledgeOwner } from "@/lib/creator-pledges";
import { notificationService } from "@/services/db/notification.service";

/**
 * Creator hands a physical order to a carrier.
 *
 * Only `SHIPPED` can be set here. `DELIVERED` belongs to the backer, the 7-day escrow timer or an
 * admin, and the money only moves through `releaseHeldReward` — a creator must never be able to
 * release escrow to themselves.
 */
const shipSchema = z.object({
  carrier: z.string().min(2).max(80),
  trackingNumber: z.string().min(4).max(64),
});

export async function POST(request: Request, context: { params: Promise<{ pledgeId: string }> }) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
  if (!user?.id) return NextResponse.json({ error: "Please log in." }, { status: 401 });

  const { pledgeId } = await context.params;
  const parsed = shipSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter the carrier and the tracking number." }, { status: 400 });
  }

  try {
    return await markShipped(pledgeId, parsed.data, { ...user, id: user.id });
  } catch (error) {
    console.error("[creator/orders/ship]", error);
    return NextResponse.json({ error: "Could not update this order." }, { status: 500 });
  }
}

async function markShipped(
  pledgeId: string,
  input: { carrier: string; trackingNumber: string },
  user: { id: string; role?: string; isAdmin?: boolean },
) {
  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
    select: {
      id: true,
      status: true,
      userId: true,
      fulfillmentType: true,
      fulfillmentStatus: true,
      trackingNumber: true,
      handedToCarrierAt: true,
      campaigns: { select: { creatorId: true, title: true } },
      rewards: {
        select: {
          title: true,
          campaigns: { select: { creatorId: true } },
          projects: { select: { creatorId: true } },
        },
      },
    },
  });
  if (!pledge) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  // A post-campaign shop order has no campaign of its own: the reward is what links it back to
  // the creator's campaign or project, so the shared ownership check is what decides here.
  const isCreator = isCreatorPledgeOwner(pledge, user.id);
  const isAdmin = isAdminActor(user);
  if (!isCreator && !isAdmin) {
    return NextResponse.json({ error: "You cannot manage this order." }, { status: 403 });
  }
  if (pledge.status !== "SUCCESS") {
    return NextResponse.json({ error: "Only a paid order can be shipped." }, { status: 400 });
  }
  if (pledge.fulfillmentType !== "PHYSICAL") {
    return NextResponse.json({ error: "This order is not a physical reward." }, { status: 400 });
  }
  if (pledge.fulfillmentStatus !== "PROCESSING") {
    return NextResponse.json(
      { error: "This order is not waiting to be shipped any more." },
      { status: 409 },
    );
  }

  const now = new Date();
  const updated = await prisma.pledges.updateMany({
    where: { id: pledge.id, status: "SUCCESS", fulfillmentStatus: "PROCESSING" },
    data: {
      fulfillmentStatus: "SHIPPED",
      shippingProvider: input.carrier.trim(),
      trackingNumber: input.trackingNumber.trim(),
      handedToCarrierAt: pledge.handedToCarrierAt || now,
      updatedAt: now,
    },
  });
  if (updated.count !== 1) {
    return NextResponse.json({ error: "This order was updated in another session." }, { status: 409 });
  }

  await createAuditLog({
    userId: user.id,
    action: "UPDATE",
    entityType: "PLEDGE",
    entityId: pledge.id,
    oldValue: { fulfillmentStatus: "PROCESSING", trackingNumber: pledge.trackingNumber },
    newValue: {
      fulfillmentStatus: "SHIPPED",
      carrier: input.carrier.trim(),
      trackingNumber: input.trackingNumber.trim(),
    },
    reason: "Creator handed the order to the carrier",
  });

  if (pledge.userId) {
    notificationService.send({
      userId: pledge.userId,
      type: "SYSTEM",
      title: "Order on its way",
      message: `${pledge.rewards?.title || pledge.campaigns?.title || "Your order"} was handed to ${input.carrier.trim()}. Tracking: ${input.trackingNumber.trim()}.`,
      payload: { pledgeId: pledge.id, href: `/don-hang/${pledge.id}` },
    });
  }

  return NextResponse.json({
    success: true,
    status: "SHIPPED",
    message: `Order marked as shipped with ${input.carrier.trim()} (${input.trackingNumber.trim()}).`,
  });
}
