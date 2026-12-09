import "server-only";
import crypto from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { executeRaw, queryRaw } from "@/lib/sql/raw";
import { prisma } from "@/lib/prisma";
import { readIntegrationSettings } from "@/lib/integration-settings";

export type DsrRequestType = "EXPORT" | "DELETE_ACCOUNT" | "RESTRICT_PROCESSING" | "COMPLAINT";

export interface DsrRequestRow {
  id: string;
  userId: string;
  type: DsrRequestType;
  status: string;
  reason: string | null;
  processedAt: string | null;
  createdAt: string;
}

let ready: Promise<void> | null = null;

function ensureDsrTable() {
  ready ??= (async () => {
    await executeRaw(`CREATE TABLE IF NOT EXISTS dsr_requests (
  id NVARCHAR(64) NOT NULL PRIMARY KEY,
  userId NVARCHAR(450) NOT NULL,
  type NVARCHAR(40) NOT NULL,
  status NVARCHAR(32) NOT NULL DEFAULT 'COMPLETED',
  reason NVARCHAR(500) NULL,
  processedAt DATETIME2 NULL,
  createdAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
)`);
    await executeRaw(
      `CREATE INDEX IF NOT EXISTS ix_dsr_requests_user ON dsr_requests (userId, createdAt)`,
    );
  })().catch((error) => {
    ready = null;
    throw error;
  });
  return ready;
}

export async function recordDsrRequest(input: {
  userId: string;
  type: DsrRequestType;
  status?: string;
  reason?: string | null;
  completed?: boolean;
}): Promise<string> {
  await ensureDsrTable();
  const id = crypto.randomUUID();
  const now = new Date();
  await executeRaw(
    `INSERT INTO dsr_requests (id, userId, type, status, reason, processedAt, createdAt)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    id,
    input.userId,
    input.type,
    input.status || (input.completed ? "COMPLETED" : "RECEIVED"),
    input.reason ? input.reason.slice(0, 500) : null,
    input.completed ? now : null,
    now,
  );
  return id;
}

export async function listUserDsrRequests(userId: string): Promise<DsrRequestRow[]> {
  if (!userId) return [];
  await ensureDsrTable();
  const rows = await queryRaw<
    Array<{
      id: string;
      userId: string;
      type: string;
      status: string;
      reason: string | null;
      processedAt: Date | string | null;
      createdAt: Date | string;
    }>
  >(
    `SELECT id, userId, type, status, reason, processedAt, createdAt
     FROM dsr_requests WHERE userId = $1 ORDER BY createdAt DESC`,
    userId,
  );
  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    type: row.type as DsrRequestType,
    status: row.status,
    reason: row.reason,
    processedAt: row.processedAt
      ? row.processedAt instanceof Date
        ? row.processedAt.toISOString()
        : String(row.processedAt)
      : null,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
  }));
}

function extractKycPublicId(url?: string | null): string | null {
  if (!url) return null;
  const match = url.match(/publicId=([^&]+)/);
  if (match?.[1]) return decodeURIComponent(match[1]);
  return null;
}

/**
 * Deletes/anonymizes a user's personal data under Law 91/2025/QH15 while retaining
 * legally required accounting/invoice records per Vietnamese Accounting Law.
 */
export async function anonymizeAndDeleteAccount(userId: string, reason?: string | null) {
  const kyc = await prisma.kyc_info.findUnique({
    where: { userId },
    select: { idCardFrontImage: true, idCardBackImage: true, selfieImage: true },
  });

  // 1. Delete private KYC media from Cloudinary if configured
  if (kyc) {
    const publicIds = [kyc.idCardFrontImage, kyc.idCardBackImage, kyc.selfieImage]
      .map(extractKycPublicId)
      .filter((id): id is string => Boolean(id));
    if (publicIds.length > 0) {
      try {
        const settings = await readIntegrationSettings();
        if (settings.cloudinaryCloudName && settings.cloudinaryApiKey && settings.cloudinaryApiSecret) {
          cloudinary.config({
            cloud_name: settings.cloudinaryCloudName,
            api_key: settings.cloudinaryApiKey,
            api_secret: settings.cloudinaryApiSecret,
          });
          await Promise.all(
            publicIds.map((pid) =>
              cloudinary.uploader.destroy(pid, { type: "authenticated" }).catch(() => undefined),
            ),
          );
        }
      } catch {
        // Continue DB erasure even if remote media cleanup fails
      }
    }
  }

  // 2. Delete non-accounting personal records
  await Promise.all([
    prisma.kyc_info.deleteMany({ where: { userId } }),
    prisma.user_addresses.deleteMany({ where: { userId } }),
    prisma.password_reset_tokens.deleteMany({ where: { userId } }),
    prisma.payment_methods.deleteMany({ where: { userId } }),
    prisma.user_metadata.deleteMany({ where: { userId } }),
    prisma.analytics_events.deleteMany({ where: { userId } }),
    prisma.blog_view_logs.deleteMany({ where: { userId } }),
    prisma.platform_settings.deleteMany({
      where: { key: { in: [`user_ai_config:${userId}`, `ai_daily_usage:${userId}`] } },
    }),
    executeRaw(`DELETE FROM saved_payment_accounts WHERE userId = $1`, userId).catch(() => undefined),
  ]);

  // 3. Anonymize user row (preserves FK integrity for accounting/pledge records)
  const anonymizedEmail = `deleted_${userId.slice(0, 12)}_${Date.now()}@anonymized.local`;
  await prisma.users.update({
    where: { id: userId },
    data: {
      email: anonymizedEmail,
      password: null,
      name: "Người dùng đã xóa",
      displayName: "Người dùng đã xóa",
      avatar: null,
      image: null,
      coverImage: null,
      phone: null,
      bio: null,
      idCard: null,
      businessLicense: null,
      bankAccount: null,
      bankName: null,
      location: null,
      website: null,
      shippingAddress: null,
      socialLinks: null,
      status: "DELETED",
      updatedAt: new Date(),
    },
  });

  await recordDsrRequest({
    userId,
    type: "DELETE_ACCOUNT",
    status: "COMPLETED",
    reason: reason || "Yêu cầu xóa dữ liệu theo Luật 91/2025/QH15",
    completed: true,
  });
}
