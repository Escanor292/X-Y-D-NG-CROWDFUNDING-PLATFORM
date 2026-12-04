import { prisma } from "@/lib/prisma";
import { hasMembershipRights } from "@/lib/membership-state";
import { normalizeBenefits } from "@/lib/membership-benefits";

export async function canViewMemberProject(params: {
  creatorId: string;
  memberAccess?: string | null;
  memberMinAmount?: unknown;
  viewerId?: string | null;
  isOwner?: boolean;
  isAdmin?: boolean;
}) {
  if ((params.memberAccess || "PUBLIC") !== "MEMBERS") return true;
  if (params.isOwner || params.isAdmin) return true;
  if (!params.viewerId) return false;
  const membership = await prisma.memberships.findUnique({
    where: { supporterId_creatorId: { supporterId: params.viewerId, creatorId: params.creatorId } },
    select: {
      status: true,
      currentPeriodEnd: true,
      holdUntil: true,
      graceUntil: true,
      tier_versions: { select: { amount: true, resolvedBenefits: true } },
    },
  });
  if (!membership || !hasMembershipRights(membership)) return false;
  if (!normalizeBenefits(membership.tier_versions?.resolvedBenefits).includes("PROJECT")) return false;
  const minimum = Number(params.memberMinAmount || 0);
  if (minimum > 0 && Number(membership.tier_versions?.amount || 0) < minimum) return false;
  return true;
}
