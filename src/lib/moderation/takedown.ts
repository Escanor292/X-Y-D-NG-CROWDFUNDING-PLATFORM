import { prisma } from '@/lib/prisma';
import { executeRaw, queryRaw } from "@/lib/sql/raw";
import { createAuditLog } from '@/lib/audit';
import { cacheInvalidatePrefix, CAMPAIGNS_CACHE_PREFIX } from '@/lib/redis-cache';
import { ensureTableColumns } from './review-columns';
import { canRestoreCanceledCampaign, canTakedownCampaign, normalizeRejectReason } from './policy';
import { notifyOwner } from './notify-admins';
import { ensureCampaignReviewColumns } from './campaign-review';

const PROJECT_COLUMNS = [
  { name: 'lockReason', sqlType: 'TEXT' },
  { name: 'lockedAt', sqlType: 'TIMESTAMP(3)' },
  { name: 'lockedBy', sqlType: 'TEXT' },
];

const REWARD_COLUMNS = [
  { name: 'hideReason', sqlType: 'TEXT' },
  { name: 'hiddenAt', sqlType: 'TIMESTAMP(3)' },
  { name: 'hiddenBy', sqlType: 'TEXT' },
];

export async function ensureProjectLockColumns(): Promise<void> {
  await ensureTableColumns('projects', PROJECT_COLUMNS);
}

export async function ensureRewardHideColumns(): Promise<void> {
  await ensureTableColumns('rewards', REWARD_COLUMNS);
}

export async function takedownProject(params: {
  id: string;
  locked: boolean;
  reason?: string;
  adminId: string;
}) {
  const project = await prisma.projects.findUnique({
    where: { id: params.id },
    select: { id: true, title: true, slug: true, isLocked: true, creatorId: true },
  });
  if (!project) throw new Error('Project not found');

  const reason = params.locked ? normalizeRejectReason(params.reason) : null;
  if (params.locked && !reason) throw new Error('Enter a reason when locking the project');

  const updated = await prisma.projects.update({
    where: { id: params.id },
    data: { isLocked: params.locked },
    select: { id: true, isLocked: true },
  });

  await ensureProjectLockColumns();
  try {
    await executeRaw(
      `UPDATE projects
       SET "lockReason" = $1, "lockedAt" = $2, "lockedBy" = $3, "updatedAt" = NOW()
       WHERE id = $4`,
      reason,
      params.locked ? new Date() : null,
      params.locked ? params.adminId : null,
      params.id
    );
  } catch (error) {
    console.error('[MODERATION] project lock extra columns failed:', error);
  }

  await createAuditLog({
    userId: params.adminId,
    action: params.locked ? 'REJECT' : 'APPROVE',
    entityType: 'projects',
    entityId: params.id,
    oldValue: { isLocked: project.isLocked },
    newValue: { isLocked: updated.isLocked },
    reason,
  });

  await notifyOwner({
    userId: project.creatorId,
    type: 'CONTENT_HIDDEN',
    title: params.locked ? 'Project has been locked' : 'Project has been reopened',
    message: params.locked
      ? `Project “${project.title}” has been locked. Reason: ${reason}`
      : `Project “${project.title}” has been reopened and is visible on the public page.`,
    href: `/projects/${project.slug || project.id}`,
  });

  return updated;
}

export async function takedownProduct(params: {
  id: string;
  locked: boolean;
  reason?: string;
  adminId: string;
}) {
  const product = await prisma.rewards.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      title: true,
      isActive: true,
      campaigns: { select: { slug: true, creatorId: true, title: true } },
      projects: { select: { slug: true, creatorId: true, title: true } },
    },
  });
  if (!product) throw new Error('Product not found');

  const ownerId = product.campaigns?.creatorId || product.projects?.creatorId;
  const reason = params.locked ? normalizeRejectReason(params.reason) : null;
  if (params.locked && !reason) throw new Error('Enter a reason when hiding the product');

  const updated = await prisma.rewards.update({
    where: { id: params.id },
    data: { isActive: !params.locked },
    select: { id: true, isActive: true },
  });

  await ensureRewardHideColumns();
  try {
    await executeRaw(
      `UPDATE rewards
       SET "hideReason" = $1, "hiddenAt" = $2, "hiddenBy" = $3, "updatedAt" = NOW()
       WHERE id = $4`,
      reason,
      params.locked ? new Date() : null,
      params.locked ? params.adminId : null,
      params.id
    );
  } catch (error) {
    console.error('[MODERATION] product hide extra columns failed:', error);
  }

  await createAuditLog({
    userId: params.adminId,
    action: params.locked ? 'REJECT' : 'APPROVE',
    entityType: 'rewards',
    entityId: params.id,
    oldValue: { isActive: product.isActive },
    newValue: { isActive: updated.isActive },
    reason,
  });

  if (ownerId) {
    await notifyOwner({
      userId: ownerId,
      type: 'CONTENT_HIDDEN',
      title: params.locked ? 'Product was hidden' : 'Product is visible again',
      message: params.locked
        ? `Product “${product.title}” has been hidden. Reason: ${reason}`
        : `Product “${product.title}” is visible again.`,
      href: `/products/${product.id}`,
    });
  }

  return updated;
}

export async function takedownCampaign(params: {
  id: string;
  locked: boolean;
  reason?: string;
  adminId: string;
}) {
  const campaign = await prisma.campaigns.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      creatorId: true,
      _count: { select: { pledges: { where: { status: 'SUCCESS' } } } },
    },
  });
  if (!campaign) throw new Error('Campaign not found');

  await ensureCampaignReviewColumns();

  if (params.locked) {
    if (!canTakedownCampaign(campaign.status)) {
      throw new Error('You can only remove a live campaign. For campaigns pending review, use Approve / Reject.');
    }
    const reason = normalizeRejectReason(params.reason);
    if (!reason) throw new Error('Enter a reason when taking the campaign down');

    await prisma.campaigns.update({
      where: { id: params.id },
      data: { status: 'CANCELED' },
    });
    try {
      await executeRaw(
        `UPDATE campaigns
         SET "rejectionReason" = $1,
             "reviewedAt" = NOW(),
             "reviewedBy" = $2,
             "moderationAction" = 'TAKEDOWN',
             "updatedAt" = NOW()
         WHERE id = $3`,
        reason,
        params.adminId,
        params.id
      );
    } catch (error) {
      console.error('[MODERATION] campaign takedown extra columns failed:', error);
    }

    await createAuditLog({
      userId: params.adminId,
      action: 'CANCEL',
      entityType: 'campaigns',
      entityId: params.id,
      oldValue: { status: campaign.status },
      newValue: { status: 'CANCELED', moderationAction: 'TAKEDOWN' },
      reason,
    });
    await notifyOwner({
      userId: campaign.creatorId,
      type: 'CONTENT_HIDDEN',
      title: 'Campaign removed',
      message: `Campaign “${campaign.title}” has been removed from the public page. Reason: ${reason}`,
      href: `/dashboard/creator/edit/${campaign.slug}`,
    });
    await cacheInvalidatePrefix(CAMPAIGNS_CACHE_PREFIX).catch(() => undefined);
    return { id: campaign.id, status: 'CANCELED' as const };
  }

  const extra = await queryRaw<Array<{ moderationAction: string | null }>>(
    `SELECT "moderationAction" FROM campaigns WHERE id = $1`,
    params.id
  ).catch(() => [] as Array<{ moderationAction: string | null }>);
  const moderationAction = extra[0]?.moderationAction ?? null;

  if (
    !canRestoreCanceledCampaign({
      status: campaign.status,
      moderationAction,
      successPledgeCount: campaign._count.pledges,
    })
  ) {
    throw new Error('Could not reopen a rejected campaign in the queue. The Creator needs to edit it and submit it again.');
  }

  await prisma.campaigns.update({
    where: { id: params.id },
    data: { status: 'ACTIVE' },
  });
  try {
    await executeRaw(
      `UPDATE campaigns
       SET "rejectionReason" = NULL,
           "moderationAction" = 'APPROVE',
           "reviewedAt" = NOW(),
           "reviewedBy" = $1,
           "updatedAt" = NOW()
       WHERE id = $2`,
      params.adminId,
      params.id
    );
  } catch (error) {
    console.error('[MODERATION] campaign restore extra columns failed:', error);
  }

  await createAuditLog({
    userId: params.adminId,
    action: 'APPROVE',
    entityType: 'campaigns',
    entityId: params.id,
    oldValue: { status: campaign.status, moderationAction },
    newValue: { status: 'ACTIVE' },
    reason: 'Reopen the campaign after it was taken down',
  });
  await notifyOwner({
    userId: campaign.creatorId,
    type: 'CAMPAIGN_APPROVED',
    title: 'Campaign has been reopened',
    message: `Campaign “${campaign.title}” has been reopened by an admin and is live.`,
    href: `/campaigns/${campaign.slug}`,
  });
  await cacheInvalidatePrefix(CAMPAIGNS_CACHE_PREFIX).catch(() => undefined);
  return { id: campaign.id, status: 'ACTIVE' as const };
}
