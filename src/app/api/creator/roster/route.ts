import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loadSeatLimits } from "@/lib/membership-benefits";
import { effectiveMembershipState, holdsMembershipSeat } from "@/lib/membership-state";

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const tiers = await prisma.support_tiers.findMany({
    where: { creatorId: userId },
    orderBy: [{ amount: "asc" }],
    select: { id: true, title: true, isActive: true, amount: true },
  });
  const seats = await loadSeatLimits(tiers.map((tier) => tier.id));
  const members = await prisma.memberships.findMany({
    where: { creatorId: userId },
    select: {
      id: true,
      tierId: true,
      pendingTierId: true,
      pendingKind: true,
      status: true,
      currentPeriodEnd: true,
      holdUntil: true,
      graceUntil: true,
      isAnonymous: true,
      showNameToCreator: true,
      supporter: { select: { name: true, displayName: true } },
      tier_versions: { select: { createdAt: true, amount: true } },
    },
  });
  return NextResponse.json({
    tiers: tiers.map((tier) => {
      const people = members.filter((member) => holdsMembershipSeat(member, tier.id) || (member.tierId === tier.id && !["ENDED", "EXPIRED"].includes(effectiveMembershipState(member))));
      const used = people.filter((member) => effectiveMembershipState(member) === "ACTIVE" && member.tierId === tier.id).length;
      const held = people.length;
      const limit = seats.get(tier.id) ?? null;
      return {
        id: tier.id,
        title: tier.title,
        isActive: tier.isActive,
        seatLimit: limit,
        used,
        held,
        free: limit ? Math.max(0, limit - held) : null,
        members: people.map((member) => {
          const real = member.supporter.displayName || member.supporter.name;
          const hidden = member.isAnonymous && !member.showNameToCreator;
          return {
            id: member.id,
            name: hidden ? "Anonymous" : real,
            publicAnonymous: member.isAnonymous,
            state: effectiveMembershipState(member),
            endsAt: member.currentPeriodEnd?.toISOString() || null,
            versionAt: member.tier_versions?.createdAt?.toISOString() || null,
          };
        }),
      };
    }),
  });
}
