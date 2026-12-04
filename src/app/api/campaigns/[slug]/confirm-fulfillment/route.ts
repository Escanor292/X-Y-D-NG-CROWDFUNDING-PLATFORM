import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { campaignHasSellableRewards } from "@/lib/funding-model";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { slug } = await context.params;
  const campaign = await prisma.campaigns.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
    select: {
      id: true,
      slug: true,
      creatorId: true,
      status: true,
      fulfillmentConfirmedAt: true,
      _count: { select: { rewards: true } },
    },
  });
  if (!campaign) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  if (campaign.creatorId !== session.user.id) {
    return NextResponse.json({ error: "No permission to confirm delivery" }, { status: 403 });
  }
  if (!campaignHasSellableRewards(campaign._count.rewards)) {
    return NextResponse.json({ error: "Campaign has no products to deliver" }, { status: 400 });
  }
  if (!["SUCCESS", "FAILED", "ACTIVE"].includes(campaign.status)) {
    return NextResponse.json({ error: "Too early to confirm delivery" }, { status: 400 });
  }
  const updated = await prisma.campaigns.update({
    where: { id: campaign.id },
    data: { fulfillmentConfirmedAt: campaign.fulfillmentConfirmedAt || new Date(), updatedAt: new Date() },
    select: { id: true, fulfillmentConfirmedAt: true, status: true },
  });
  return NextResponse.json({
    ok: true,
    campaign: updated,
    message: "Committed to deliver (even if the goal is not met).",
  });
}
