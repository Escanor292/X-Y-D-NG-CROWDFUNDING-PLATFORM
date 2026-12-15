import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import prisma from "@/lib/prisma";
import { cacheInvalidatePrefix, CAMPAIGNS_CACHE_PREFIX } from "@/lib/redis-cache";
import { applyCampaignReview } from "@/lib/moderation/campaign-review";
import { normalizeRejectReason } from "@/lib/moderation/policy";
import { notifyOwner } from "@/lib/moderation/notify-admins";

const ALLOWED_STATUSES = new Set(["ACTIVE", "CANCELED"]);

function isAdmin(user: any) {
  return user?.role === "ADMIN" || user?.isAdmin === true;
}

/** PATCH /api/admin/campaigns/[id]/review */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user || !isAdmin(session.user)) {
      return NextResponse.json({ error: "You don't have permission to do this" }, { status: 403 });
    }
    if (!(await userHasPermission(session?.user as any, "admin.review"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const status = typeof body.status === "string" ? body.status : "";
    const reason = typeof body.reason === "string" ? body.reason : "";
    const reviewerNote = typeof body.reviewerNote === "string" ? body.reviewerNote : "";

    if (!ALLOWED_STATUSES.has(status)) {
      return NextResponse.json({ error: "Invalid approval status" }, { status: 400 });
    }
    if (status === "CANCELED" && !normalizeRejectReason(reason)) {
      return NextResponse.json({ error: "Enter a rejection reason so the creator can fix it and resubmit" }, { status: 400 });
    }

    const campaign = await prisma.campaigns.findUnique({
      where: { id },
      select: { id: true, status: true, title: true, slug: true, creatorId: true },
    });

    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    if (campaign.status !== "PENDING_REVIEW") {
      return NextResponse.json(
        { error: "Only campaigns pending review can be processed" },
        { status: 409 },
      );
    }

    await applyCampaignReview({
      campaignId: id,
      status: status as "ACTIVE" | "CANCELED",
      reason,
      reviewerId: (session.user as any).id,
      reviewerNote,
      action: status === "ACTIVE" ? "APPROVE" : "REJECT",
    });

    const updated = await prisma.campaigns.findUnique({
      where: { id },
      select: { id: true, title: true, status: true, updatedAt: true },
    });

    const trimmed = normalizeRejectReason(reason);
    await notifyOwner({
      userId: campaign.creatorId,
      type: status === "ACTIVE" ? "CAMPAIGN_APPROVED" : "CAMPAIGN_REJECTED",
      title: status === "ACTIVE" ? "Campaign has been approved" : "Campaign not approved",
      message:
        status === "ACTIVE"
          ? `Campaign “${campaign.title}” has been approved by an admin and is now live.`
          : `Campaign “${campaign.title}” was rejected.${trimmed ? ` Reason: ${trimmed}` : ""} Edit it and submit for review again.`,
      href: `/dashboard/creator/edit/${campaign.slug}`,
    });

    await cacheInvalidatePrefix(CAMPAIGNS_CACHE_PREFIX).catch((cacheError) => {
      console.warn("[ADMIN_CAMPAIGN_REVIEW_CACHE_INVALIDATION]", cacheError);
    });

    return NextResponse.json({ campaign: updated });
  } catch (error) {
    console.error("[PATCH /api/admin/campaigns/[id]/review]", error);
    return NextResponse.json({ error: "Could not update the campaign status" }, { status: 500 });
  }
}
