import { NextResponse } from "next/server";
import { unauthorizedCron } from "@/lib/cron-auth";
import { prisma } from "@/lib/prisma";
import { analyticsService } from "@/services/db/analytics.service";

/**
 * CRON: Automated data retention purge under Law 91/2025/QH15.
 * - Purges analytics_events older than analytics_settings.ttlDays (default 180 days)
 * - Purges blog_view_logs (IP/User-Agent) older than 90 days
 * - Purges expired password_reset_tokens older than 7 days
 */
export async function GET(request: Request) {
  const denied = await unauthorizedCron(request);
  if (denied) return denied;

  try {
    const now = Date.now();
    const ttlDays = await analyticsService.getTtlDays();
    const analyticsCutoff = new Date(now - ttlDays * 24 * 60 * 60 * 1000);
    const blogViewCutoff = new Date(now - 90 * 24 * 60 * 60 * 1000);
    const resetTokenCutoff = new Date(now - 7 * 24 * 60 * 60 * 1000);

    const [analyticsPurged, blogViewsPurged, resetTokensPurged] = await Promise.all([
      prisma.analytics_events.deleteMany({ where: { createdAt: { lt: analyticsCutoff } } }),
      prisma.blog_view_logs.deleteMany({ where: { viewedAt: { lt: blogViewCutoff } } }),
      prisma.password_reset_tokens.deleteMany({ where: { expiresAt: { lt: resetTokenCutoff } } }),
    ]);

    return NextResponse.json({
      success: true,
      policy: "Law 91/2025/QH15 Retention Schedule",
      deleted: {
        analyticsEvents: analyticsPurged.count,
        analyticsTtlDays: ttlDays,
        blogViewLogs: blogViewsPurged.count,
        expiredResetTokens: resetTokensPurged.count,
      },
    });
  } catch (error: any) {
    console.error("[CRON data-retention]", error);
    return NextResponse.json({ error: error?.message || "Retention cleanup failed" }, { status: 500 });
  }
}
