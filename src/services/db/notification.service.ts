import { prisma } from '@/lib/prisma';
import { sendNotificationEmail } from '@/lib/mail';
import { normalizeNotificationSettings, notificationPreferenceKey } from '@/lib/profile-settings';

export type NotificationType =
    | 'PLEDGE_RECEIVED'
    | 'PAYMENT_SUCCESS'
    | 'PAYMENT_FAILED'
    | 'CAMPAIGN_APPROVED'
    | 'CAMPAIGN_REJECTED'
    | 'CAMPAIGN_SUBMITTED'
    | 'BLOG_APPROVED'
    | 'BLOG_REJECTED'
    | 'BLOG_SUBMITTED'
    | 'CAMPAIGN_FOLLOWED'
    | 'CAMPAIGN_UPDATE'
    | 'COMMENT_RECEIVED'
    | 'COMMENT_REPLY'
    | 'COMMENT_MENTION'
    | 'CAMPAIGN_ENDING'
    | 'REFUND_PROCESSED'
    | 'KYC_APPROVED'
    | 'KYC_REJECTED'
    | 'CONTENT_HIDDEN'
    | 'BROKEN_LINK'
    | 'SYSTEM';

export interface NotificationPayload {
    href?: string;
    campaignId?: string;
    pledgeId?: string;
    commentId?: string;
    amount?: number;
    extra?: Record<string, unknown>;
}

class NotificationService {
    public send(data: {
        userId: string;
        type: NotificationType;
        title: string;
        message: string;
        payload?: NotificationPayload;
    }): void {
        Promise.resolve().then(async () => {
            try {
                const recipient = await prisma.users.findUnique({
                    where: { id: data.userId },
                    select: { email: true, name: true, notificationSettings: true },
                });
                const settings = normalizeNotificationSettings(recipient?.notificationSettings);
                if (!settings[notificationPreferenceKey(data.type)]) return;

                await prisma.notifications.create({
                    data: {
                        userId: data.userId,
                        type: data.type,
                        title: data.title,
                        message: data.message,
                        payload: (data.payload ?? {}) as any,
                    },
                });

                await this.deliverEmail({
                    email: recipient?.email,
                    name: recipient?.name,
                    title: data.title,
                    message: data.message,
                    href: data.payload?.href,
                });
            } catch (err) {
                console.warn('[NOTIFICATION] send failed', err);
            }
        });
    }

    public sendBulk(
        userIds: string[],
        data: Omit<Parameters<NotificationService['send']>[0], 'userId'>
    ): void {
        if (userIds.length === 0) return;
        Promise.resolve().then(async () => {
            try {
                const recipients = await prisma.users.findMany({
                    where: { id: { in: userIds } },
                    select: { id: true, email: true, name: true, notificationSettings: true },
                });
                const preference = notificationPreferenceKey(data.type);
                const allowed = recipients.filter(
                    (r) => normalizeNotificationSettings(r.notificationSettings)[preference]
                );
                if (allowed.length === 0) return;
                await prisma.notifications.createMany({
                    data: allowed.map((recipient) => ({
                        userId: recipient.id,
                        type: data.type,
                        title: data.title,
                        message: data.message,
                        payload: (data.payload ?? {}) as any,
                    })),
                });

                // Gửi kèm email, tối đa 200 người mỗi lượt để không dội API của nhà cung cấp.
                const targets = allowed.slice(0, 200);
                for (let index = 0; index < targets.length; index += 10) {
                    await Promise.all(
                        targets.slice(index, index + 10).map((recipient) =>
                            this.deliverEmail({
                                email: recipient.email,
                                name: recipient.name,
                                title: data.title,
                                message: data.message,
                                href: data.payload?.href,
                            })
                        )
                    );
                }
            } catch (err) {
                console.warn('[NOTIFICATION] sendBulk failed', err);
            }
        });
    }

    /** Gửi bản email của thông báo. Không có email hoặc thiếu cấu hình thì bỏ qua êm. */
    private async deliverEmail(data: {
        email?: string | null;
        name?: string | null;
        title: string;
        message: string;
        href?: string;
    }): Promise<void> {
        if (!data.email) return;
        await sendNotificationEmail(data);
    }

    public async markAsRead(notificationId: string, userId: string): Promise<void> {
        await prisma.notifications.updateMany({
            where: { id: notificationId, userId },
            data: { isRead: true, readAt: new Date() },
        });
    }

    public async markAllAsRead(userId: string): Promise<void> {
        await prisma.notifications.updateMany({
            where: { userId, isRead: false },
            data: { isRead: true, readAt: new Date() },
        });
    }

    public async delete(notificationId: string, userId: string): Promise<void> {
        await prisma.notifications.deleteMany({ where: { id: notificationId, userId } });
    }

    public async getForUser(userId: string, limit = 20, skip = 0) {
        return prisma.notifications.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            skip,
            take: limit,
        });
    }

    public async countUnread(userId: string): Promise<number> {
        return prisma.notifications.count({ where: { userId, isRead: false } });
    }
}

export const notificationService = new NotificationService();
