import { prisma } from "@/lib/prisma";

/**
 * Tenant Isolation & Query Guard Helper
 * Keep database queries scoped to the tenant or creator
 */
export function createTenantQueryGuard(creatorId: string) {
  return {
    campaignFilter: { creatorId },
    pledgeFilter: {
      campaigns: { creatorId },
    },
    rewardFilter: {
      campaigns: { creatorId },
    },
  };
}

/**
 * Check whether a user may administer a shop or campaign
 */
export async function assertTenantAccess(userId: string, campaignId: string): Promise<boolean> {
  const campaign = await prisma.campaigns.findFirst({
    where: { id: campaignId, creatorId: userId },
    select: { id: true },
  });

  return Boolean(campaign);
}

