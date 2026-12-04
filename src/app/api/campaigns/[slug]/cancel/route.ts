import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUser } from "@/lib/auth";
import { processCampaignRefund } from "@/lib/payment/refund";

/**
 * POST /api/campaigns/[slug]/cancel
 * Creator or admin cancels the project -> refund the ledger (not yet paid out by the bank).
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getUser();
    if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

    const { slug: campaignId } = await context.params;
    const { reason } = await request.json().catch(() => ({ reason: "Creator cancelled the project" }));

    const campaign = await prisma.campaigns.findFirst({
      where: { OR: [{ id: campaignId }, { slug: campaignId }] },
      include: { users: true },
    });

    if (!campaign) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const isOwner = campaign.creatorId === user.id;
    const isAdmin = user.role === "ADMIN" || user.isAdmin === true;
    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: "No permission to cancel this project" }, { status: 403 });
    }

    if (campaign.status === "FAILED" || campaign.status === "CANCELED") {
      return NextResponse.json({ error: "This project was already cancelled" }, { status: 400 });
    }

    const now = new Date();
    await prisma.campaigns.update({
      where: { id: campaign.id },
      data: {
        status: "FAILED",
        closedAmount: campaign.currentAmount,
        closedAt: now,
        updatedAt: now,
      },
    });

    if (typeof reason === "string" && reason.trim()) {
      await prisma.pledges.updateMany({
        where: { campaignId: campaign.id, status: "SUCCESS" },
        data: { cancellationReason: reason.trim().slice(0, 500), updatedAt: now },
      });
    }

    const result = await processCampaignRefund(campaign.id);

    return NextResponse.json({
      success: true,
      message: `The project was cancelled. Ledger refunds were processed for ${result.refundedCount}/${result.total ?? 0} transactions.`,
      refundedCount: result.refundedCount,
      note: result.note,
    });
  } catch (error: any) {
    console.error("Cancel campaign error:", error);
    return NextResponse.json({ error: error.message || "System error" }, { status: 500 });
  }
}
