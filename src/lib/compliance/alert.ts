import "server-only";
import { prisma } from "@/lib/prisma";
import { redisRateLimit } from "@/lib/redis";
import { sendNotificationEmail } from "@/lib/mail";
import { readIntegrationSettings } from "@/lib/integration-settings";

const ALERT_WINDOW_SECONDS = 300; // 5 minutes
const ALERT_THRESHOLD = 15;

/**
 * Detects anomalous bursts of sensitive data access (e.g. mass KYC views) and records a
 * high-severity security alert in `activity_logs_v2` plus an optional admin notification email.
 */
export async function monitorSensitiveAccess(input: {
  actorId: string | null;
  actorEmail?: string | null;
  resource: string;
  count?: number;
}) {
  const actorKey = input.actorId || "anonymous";
  const status = await redisRateLimit(
    `security:alert:${input.resource}:${actorKey}`,
    ALERT_THRESHOLD,
    ALERT_WINDOW_SECONDS,
  ).catch(() => "ok");

  if (status !== "limited") return;

  const details = `Cảnh báo bất thường: Tài khoản ${actorKey} truy cập ${input.resource} vượt ngưỡng ${ALERT_THRESHOLD} lần/5 phút.`;
  await prisma.activity_logs_v2
    .create({
      data: {
        userId: input.actorId,
        action: "SECURITY_ALERT_SENSITIVE_ACCESS",
        entityType: input.resource,
        entityId: actorKey,
        details,
      },
    })
    .catch(() => undefined);

  const settings = await readIntegrationSettings().catch(() => null);
  const alertEmail =
    (settings?.securityAlertEmail || "").trim() ||
    (process.env.SECURITY_ALERT_EMAIL || "").trim() ||
    (settings?.platformPhone || "").trim() ||
    (process.env.PLATFORM_PHONE || "").trim();
  if (alertEmail && alertEmail.includes("@")) {
    await sendNotificationEmail({
      email: alertEmail,
      name: "Security / DPO",
      title: "[Cảnh báo bảo mật] Truy cập bất thường dữ liệu nhạy cảm",
      message: `${details} Vui lòng kiểm tra ngay nhật ký activity_logs_v2 theo quy trình ứng phó sự cố 72h (Luật 91/2025/QH15).`,
      href: "/dashboard/admin/kyc",
    }).catch(() => undefined);
  }
}
