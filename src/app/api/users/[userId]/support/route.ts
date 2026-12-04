import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeBenefits } from "@/lib/membership-benefits";
import { hasMembershipRights } from "@/lib/membership-state";

export async function GET(_request: Request, context: { params: Promise<{ userId: string }> }) {
  const { userId } = await context.params;
  const [tiers, members] = await Promise.all([
    prisma.support_tiers.findMany({
      where: { creatorId: userId, isActive: true },
      orderBy: [{ interval: "asc" }, { amount: "asc" }],
      select: { id: true, title: true, description: true, amount: true, interval: true, customPerks: true },
    }),
    prisma.memberships.findMany({
      where: { creatorId: userId, status: { in: ["ACTIVE", "GRACE", "PAST_DUE"] } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        isAnonymous: true,
        status: true,
        currentPeriodEnd: true,
        holdUntil: true,
        graceUntil: true,
        supporter: { select: { name: true, displayName: true } },
        support_tiers: { select: { title: true } },
        tier_versions: { select: { resolvedBenefits: true } },
      },
    }),
  ]);
  const withRights = members.filter((member) => hasMembershipRights(member));
  const listed = withRights.filter((member) => normalizeBenefits(member.tier_versions?.resolvedBenefits).includes("BADGE"));
  return NextResponse.json({
    tiers: tiers.map((tier) => ({ ...tier, amount: Number(tier.amount) })),
    memberCount: withRights.length,
    members: listed.slice(0, 8).map((member) => ({
      id: member.id,
      name: member.isAnonymous ? "Anonymous" : (member.supporter.displayName || member.supporter.name),
      tierTitle: member.support_tiers.title,
    })),
  });
}