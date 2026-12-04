import { hoursWaiting, isSlaOverdue, MAX_BULK_REVIEW, normalizeRejectReason, SLA_HOURS } from '@/lib/blog/blog-policy';

export { hoursWaiting, isSlaOverdue, MAX_BULK_REVIEW, normalizeRejectReason, SLA_HOURS };

export const PUBLIC_CAMPAIGN_STATUSES = ['ACTIVE', 'SUCCESS', 'FAILED'] as const;

export function isPublicCampaignStatus(status: string | null | undefined): boolean {
  return !!status && (PUBLIC_CAMPAIGN_STATUSES as readonly string[]).includes(status);
}

export function canSubmitCampaign(status: string | null | undefined, successPledgeCount = 0): boolean {
  if (status === 'DRAFT') return true;
  if (status === 'CANCELED' && successPledgeCount === 0) return true;
  return false;
}

export function canWithdrawCampaign(status: string | null | undefined): boolean {
  return status === 'PENDING_REVIEW';
}

export function canTakedownCampaign(status: string | null | undefined): boolean {
  return status === 'ACTIVE' || status === 'SUCCESS' || status === 'FAILED';
}

export function canRestoreCanceledCampaign(params: {
  status: string | null | undefined;
  moderationAction?: string | null;
  successPledgeCount?: number;
}): boolean {
  if (params.status !== 'CANCELED') return false;
  if (params.moderationAction === 'REJECT') return false;
  return (params.successPledgeCount || 0) > 0 || params.moderationAction === 'TAKEDOWN';
}

export function campaignModerationLabel(status: string, moderationAction?: string | null): string {
  if (status === 'CANCELED' && moderationAction === 'REJECT') return 'Reject';
  if (status === 'CANCELED' && moderationAction === 'TAKEDOWN') return 'Removed';
  switch (status) {
    case 'DRAFT':
      return 'Draft';
    case 'PENDING_REVIEW':
      return 'Pending review';
    case 'ACTIVE':
      return 'Active';
    case 'SUCCESS':
      return 'Success';
    case 'FAILED':
      return 'Not passed';
    case 'CANCELED':
      return 'Canceled';
    default:
      return status;
  }
}

export function lockLabel(type: 'user' | 'campaign' | 'project' | 'product', locked: boolean): string {
  if (type === 'product') return locked ? 'Show product again' : 'Hide product';
  if (type === 'project') return locked ? 'Unlock project' : 'Lock project';
  if (type === 'campaign') return locked ? 'Reopen campaign' : 'Remove campaign';
  return locked ? 'Unlock account' : 'Lock account';
}
