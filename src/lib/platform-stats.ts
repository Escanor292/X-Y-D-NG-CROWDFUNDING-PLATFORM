import "server-only";
import prisma from "@/lib/prisma";
import { queryRaw } from "@/lib/sql/raw";
import { cacheReadThrough, STATS_CACHE_KEY } from "@/lib/redis-cache";

export interface PlatformStats {
  totalFunds: string;
  totalFundsRaw: number;
  successfulCampaigns: number;
  activeCampaigns: number;
  totalBackers: number;
}

function formatFunds(totalFunds: number, locale: string = "vi"): string {
  if (totalFunds >= 1_000_000_000) {
    const value = (totalFunds / 1_000_000_000).toFixed(1);
    return locale === "vi" ? `${value} tỷ` : `${value} billion`;
  }
  if (totalFunds >= 1_000_000) {
    const value = (totalFunds / 1_000_000).toFixed(1);
    return locale === "vi" ? `${value} triệu` : `${value} million`;
  }
  return totalFunds.toLocaleString(locale === "vi" ? "vi-VN" : "en-US");
}

export function getPlatformStats(locale: string = "vi"): Promise<PlatformStats> {
  return cacheReadThrough(STATS_CACHE_KEY, 300, async () => {
    const [totalFundsResult, successfulCampaigns, activeCampaigns, backerRows] = await Promise.all([
      prisma.pledges.aggregate({
        where: { status: "SUCCESS" },
        _sum: { amount: true },
      }),
      prisma.campaigns.count({ where: { status: "SUCCESS" } }),
      prisma.campaigns.count({ where: { status: "ACTIVE" } }),
      queryRaw<Array<{ count: number }>>(
        `SELECT COUNT(*)::int AS count FROM (
            SELECT COALESCE("userId", "email") AS who
            FROM pledges
            WHERE status::text = 'SUCCESS'
              AND COALESCE("userId", "email") IS NOT NULL
            GROUP BY COALESCE("userId", "email")
        ) backers`,
      ),
    ]);

    const totalFunds = Number(totalFundsResult._sum.amount || 0);
    return {
      totalFunds: formatFunds(totalFunds, locale),
      totalFundsRaw: totalFunds,
      successfulCampaigns,
      activeCampaigns,
      totalBackers: Number(backerRows[0]?.count ?? 0),
    };
  });
}
