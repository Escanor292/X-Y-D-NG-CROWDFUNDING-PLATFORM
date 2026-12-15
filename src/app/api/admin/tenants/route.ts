import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { LIVE_PLEDGE } from "@/lib/money-buckets";

export const dynamic = "force-dynamic";

function isAdmin(user: any) {
  return user?.role === "ADMIN" || user?.isAdmin === true;
}

/**
 * GET /api/admin/tenants
 * Danh sách người bán (creator) trên nền tảng, số liệu lấy thật từ SQL Server:
 * số chiến dịch, doanh thu đã đối soát (LIVE_PLEDGE) và trạng thái KYC.
 */
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user || !isAdmin(session.user)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!(await userHasPermission(session?.user as any, "admin.commerce"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const creators = await prisma.users.findMany({
      where: { role: { in: ["CREATOR", "CREATOR_PRO", "CREATOR_PENDING"] } },
      select: {
        id: true,
        name: true,
        displayName: true,
        email: true,
        status: true,
        createdAt: true,
        kyc_info: { select: { id: true, verificationStatus: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    const creatorIds = creators.map((creator) => creator.id);

    const campaigns = creatorIds.length
      ? await prisma.campaigns.findMany({
          where: { creatorId: { in: creatorIds } },
          select: { id: true, creatorId: true, status: true },
        })
      : [];

    const campaignIds = campaigns.map((campaign) => campaign.id);

    const revenueRows = campaignIds.length
      ? await prisma.pledges.groupBy({
          by: ["campaignId"],
          where: { ...LIVE_PLEDGE, campaignId: { in: campaignIds } },
          _sum: { accountingAmount: true },
        })
      : [];

    const revenueByCampaign = new Map<string, number>();
    for (const row of revenueRows) {
      if (!row.campaignId) continue;
      revenueByCampaign.set(row.campaignId, Number(row._sum.accountingAmount || 0));
    }

    const shops = creators.map((creator) => {
      const ownedCampaigns = campaigns.filter((campaign) => campaign.creatorId === creator.id);
      const revenue = ownedCampaigns.reduce(
        (total, campaign) => total + (revenueByCampaign.get(campaign.id) || 0),
        0
      );
      const firstCampaign = ownedCampaigns[0];

      return {
        id: creator.id,
        name: creator.displayName || creator.name,
        email: creator.email,
        status: creator.status,
        joinedAt: creator.createdAt.toISOString(),
        kycId: creator.kyc_info?.id ?? null,
        kycStatus: creator.kyc_info?.verificationStatus ?? "NOT_SUBMITTED",
        campaignCount: ownedCampaigns.length,
        activeCampaignCount: ownedCampaigns.filter((campaign) => campaign.status === "ACTIVE").length,
        revenue,
        storefrontHref: firstCampaign ? `/storefront/${firstCampaign.id}` : null,
      };
    });

    return NextResponse.json(
      { shops, generatedAt: new Date().toISOString() },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error: any) {
    console.error("[GET /api/admin/tenants]", error);
    return NextResponse.json(
      { error: error?.message || "Could not load partners" },
      { status: 500 }
    );
  }
}
