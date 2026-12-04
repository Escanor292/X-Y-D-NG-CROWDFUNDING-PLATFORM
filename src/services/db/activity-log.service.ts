import { prisma } from '@/lib/prisma';

export type ActivityAction =
    | 'USER_LOGIN' | 'USER_LOGOUT' | 'USER_REGISTER'
    | 'CAMPAIGN_VIEW' | 'CAMPAIGN_SEARCH' | 'CAMPAIGN_FOLLOW'
    | 'CAMPAIGN_UNFOLLOW' | 'CAMPAIGN_SHARE'
    | 'DONATION_MODAL_OPEN' | 'DONATION_SUBMITTED'
    | 'DONATION_PAYMENT_REDIRECT' | 'DONATION_PAYMENT_CANCEL'
    | 'COMMENT_CREATE' | 'COMMENT_EDIT' | 'COMMENT_DELETE'
    | 'UPDATE_VIEW'
    | 'ADMIN_CAMPAIGN_APPROVE' | 'ADMIN_CAMPAIGN_REJECT' | 'ADMIN_USER_BAN';

export type ActivityLogInput = {
    userId?: string;
    action: ActivityAction | string;
    entityType: string;
    entityId: string;
    details?: Record<string, unknown>;
    metadata?: {
        ipAddress?: string;
        userAgent?: string;
        sessionId?: string;
        path?: string;
    };
};

/**
 * `details` and `metadata` are NVarChar columns, so they are stored as JSON text.
 * Callers that need the write to finish (an audit trail before a response) can await it;
 * a failure is swallowed so logging never breaks business logic.
 */
function toRow(data: ActivityLogInput) {
    return {
        userId: data.userId ?? null,
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId,
        details: data.details ? JSON.stringify(data.details) : null,
        metadata: data.metadata ? JSON.stringify(data.metadata) : null,
    };
}

class ActivityLogService {
    public async log(data: ActivityLogInput): Promise<void> {
        try {
            await prisma.activity_logs_v2.create({ data: toRow(data) });
        } catch (err) {
            console.warn('[ACTIVITY_LOG] insert failed', err);
        }
    }

    public async getLogs(
        filter: { userId?: string; entityType?: string; entityId?: string },
        limit = 50
    ) {
        return prisma.activity_logs_v2.findMany({
            where: filter as any,
            orderBy: { createdAt: 'desc' },
            take: limit,
        });
    }

    public async getUserLogs(userId: string, limit = 50) {
        return this.getLogs({ userId }, limit);
    }

    public async getEntityLogs(entityType: string, entityId: string, limit = 50) {
        return this.getLogs({ entityType, entityId }, limit);
    }

    public async aggregateByAction(fromDate: Date, toDate: Date) {
        return prisma.activity_logs_v2.groupBy({
            by: ['action'],
            where: { createdAt: { gte: fromDate, lte: toDate } },
            _count: { action: true },
            orderBy: { _count: { action: 'desc' } },
        });
    }

    public async getCampaignViewCount(campaignId: string): Promise<number> {
        return prisma.activity_logs_v2.count({
            where: { entityType: 'CAMPAIGN', entityId: campaignId, action: 'CAMPAIGN_VIEW' },
        });
    }
}

export const activityLogService = new ActivityLogService();
