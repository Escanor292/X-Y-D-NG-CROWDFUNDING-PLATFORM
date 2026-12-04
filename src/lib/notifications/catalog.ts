import type { NotificationType } from '@/services/db/notification.service';

export interface NotificationCatalogItem {
  type: NotificationType;
  label: string;
  description: string;
}

export const NOTIFICATION_CATALOG: NotificationCatalogItem[] = [
  { type: 'PAYMENT_SUCCESS', label: 'Payment / Library', description: 'Notify when payment succeeds and the digital product is in your Library. Tap to open your Library.' },
  { type: 'PLEDGE_RECEIVED', label: 'Support received', description: 'Notify the campaign owner when someone contributes.' },
  { type: 'CAMPAIGN_APPROVED', label: 'Campaign approved', description: 'Notify when Admin approves a campaign.' },
  { type: 'CAMPAIGN_REJECTED', label: 'Campaign rejected', description: 'Notify when Admin rejects a campaign.' },
  { type: 'CAMPAIGN_SUBMITTED', label: 'Campaign pending review', description: 'Notify Admin when a new campaign is submitted for review.' },
  { type: 'BLOG_APPROVED', label: 'Post approved', description: 'Notify when Admin approves a blog post.' },
  { type: 'BLOG_REJECTED', label: 'Post rejected', description: 'Notify when Admin rejects a blog post.' },
  { type: 'BLOG_SUBMITTED', label: 'Post awaiting review', description: 'Notify Admin when a new blog post is submitted for review.' },
  { type: 'CAMPAIGN_FOLLOWED', label: 'Someone is interested in the campaign', description: 'Notify the creator when a user follows the campaign.' },
  { type: 'CAMPAIGN_UPDATE', label: 'Update campaign', description: 'Notify when a campaign you follow has a new update.' },
  { type: 'COMMENT_RECEIVED', label: 'New comment', description: 'Notify the author when a post gets a new comment.' },
  { type: 'COMMENT_REPLY', label: 'Comment reply', description: 'Notify when someone replies to your comment.' },
  { type: 'COMMENT_MENTION', label: 'Mentions', description: 'Notify when you are mentioned in a comment.' },
  { type: 'CAMPAIGN_ENDING', label: 'Campaign ending soon', description: 'A reminder when a campaign you follow is about to close.' },
  { type: 'REFUND_PROCESSED', label: 'Refund', description: 'Notify when a refund is processed successfully.' },
  { type: 'KYC_APPROVED', label: 'Verification approved', description: 'Notify when identity verification succeeds.' },
  { type: 'KYC_REJECTED', label: 'Verification declined', description: 'Notify when a verification profile needs more information or must be resubmitted.' },
  { type: 'CONTENT_HIDDEN', label: 'Hidden / locked content', description: 'Notify when Admin hides a project or product, or removes a campaign for a violation.' },
  { type: 'BROKEN_LINK', label: 'Broken links (Creator Pro)', description: 'Warn when a link in a post, campaign, project, or product cannot be opened.' },
  { type: 'SYSTEM', label: 'System', description: 'Operational notices and important platform updates.' },
];
