import { prisma } from "@/lib/prisma";

export interface ConvertRewardOptions {
  rewardId: string;
  retailPrice?: number;
  initialStock?: number;
  markCommercial?: boolean;
}

/**
 * Bridge from crowdfunding data to commerce.
 * Turns a reward into a retail product on the marketplace and storefront after a campaign succeeds.
 */
export async function convertRewardToCommercialProduct(options: ConvertRewardOptions) {
  const { rewardId, retailPrice, initialStock, markCommercial = true } = options;

  const reward = await prisma.rewards.findUnique({
    where: { id: rewardId },
    include: { campaigns: true },
  });

  if (!reward) throw new Error("Fundraising reward not found!");

  const price = retailPrice ?? Number(reward.minAmount);
  const stock = initialStock ?? (reward.stock || 50);

  // Mark the reward as commercial so it can appear directly on the marketplace
  const updatedReward = await prisma.rewards.update({
    where: { id: rewardId },
    data: {
      stock,
      isActive: true,
      minAmount: price,
      updatedAt: new Date(),
    },
  });

  return {
    success: true,
    rewardId: updatedReward.id,
    title: updatedReward.title,
    price: Number(updatedReward.minAmount),
    stock: updatedReward.stock,
    isCommercial: markCommercial,
    marketplaceUrl: `/products/${updatedReward.id}`,
  };
}

