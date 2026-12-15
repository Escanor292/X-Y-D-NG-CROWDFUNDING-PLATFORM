import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { userHasPermission } from '@/lib/permissions';
import { prisma } from '@/lib/prisma';
import { applyCampaignReview } from '@/lib/moderation/campaign-review';
import { MAX_BULK_REVIEW, normalizeRejectReason } from '@/lib/moderation/policy';
import { notifyOwner } from '@/lib/moderation/notify-admins';
import { cacheInvalidatePrefix, CAMPAIGNS_CACHE_PREFIX } from '@/lib/redis-cache';

function isAdmin(user: any) {
  return user?.role === 'ADMIN' || user?.isAdmin === true;
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || !isAdmin(session.user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    if (!(await userHasPermission(session?.user as any, "admin.review"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await request.json().catch(() => ({}));
    const ids = Array.isArray(body.ids) ? body.ids.filter((id: unknown) => typeof id === 'string') : [];
    const status = body.status as string;
    const reason = typeof body.reason === 'string' ? body.reason : '';

    if (!['ACTIVE', 'CANCELED'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }
    if (ids.length === 0 || ids.length > MAX_BULK_REVIEW) {
      return NextResponse.json({ error: `Select between 1 and ${MAX_BULK_REVIEW} campaigns` }, { status: 400 });
    }
    if (status === 'CANCELED' && !normalizeRejectReason(reason)) {
      return NextResponse.json({ error: 'Enter a rejection reason' }, { status: 400 });
    }

    const campaigns = await prisma.campaigns.findMany({
      where: { id: { in: ids }, status: 'PENDING_REVIEW' },
      select: { id: true, title: true, slug: true, creatorId: true },
    });

    for (const campaign of campaigns) {
      await applyCampaignReview({
        campaignId: campaign.id,
        status: status as 'ACTIVE' | 'CANCELED',
        reason,
        reviewerId: session.user.id,
        action: status === 'ACTIVE' ? 'APPROVE' : 'REJECT',
      });
      const trimmed = normalizeRejectReason(reason);
      await notifyOwner({
        userId: campaign.creatorId,
        type: status === 'ACTIVE' ? 'CAMPAIGN_APPROVED' : 'CAMPAIGN_REJECTED',
        title: status === 'ACTIVE' ? 'Campaign has been approved' : 'Campaign not approved',
        message:
          status === 'ACTIVE'
            ? `Campaign “${campaign.title}” was approved by Admin.`
            : `Campaign “${campaign.title}” was rejected.${trimmed ? ` Reason: ${trimmed}` : ''}`,
        href: `/dashboard/creator/edit/${campaign.slug}`,
      });
    }

    await cacheInvalidatePrefix(CAMPAIGNS_CACHE_PREFIX).catch(() => undefined);
    return NextResponse.json({ updated: campaigns.length });
  } catch (error) {
    console.error('[API] PATCH /api/admin/campaigns/bulk', error);
    return NextResponse.json({ error: 'Could not bulk approve' }, { status: 500 });
  }
}
