import prisma from "@/lib/prisma";
import { recalculateCampaignAmount } from "@/lib/order-fulfillment";

/**
 * Release escrow for a campaign:
 * - Check milestone / fundingModel conditions (ALL_OR_NOTHING must hit the goal or already be SUCCESS).
 * - Update accountingAmount for pledges that are still held.
 * - Update the campaign currentAmount and closedAmount.
 */
export async function releaseEscrow(campaignId: string) {
  try {
    // 1. Check that the campaign exists and meets the conditions
    const campaign = await prisma.campaigns.findFirst({
      where: { OR: [{ id: campaignId }, { slug: campaignId }] },
      select: {
        id: true,
        status: true,
        goalAmount: true,
        currentAmount: true,
        fundingModel: true,
        closedAmount: true,
      },
    });

    if (!campaign) {
      return { success: false, error: "Campaign not found" };
    }

    if (campaign.status === "FAILED" || campaign.status === "CANCELED") {
      return {
        success: false,
        error: "Không thể giải ngân cho chiến dịch thất bại hoặc bị hủy",
      };
    }

    // 2. Check the fundraising milestone for ALL_OR_NOTHING
    if (campaign.fundingModel === "ALL_OR_NOTHING" && campaign.status !== "SUCCESS") {
      // Sum the valid contributions so far
      const grossPledges = await prisma.pledges.findMany({
        where: {
          campaignId: campaign.id,
          status: "SUCCESS",
          refundStatus: "NO_REFUND",
          accountingReversedAt: null,
          NOT: {
            fulfillmentStatus: { in: ["DELIVERY_FAILED", "CANCELED", "RETURNED"] },
          },
        },
        select: { amount: true },
      });
      const grossRaised = grossPledges.reduce((sum, p) => sum + Number(p.amount), 0);
      if (grossRaised < Number(campaign.goalAmount)) {
        return {
          success: false,
          error: "Chiến dịch ALL_OR_NOTHING chưa đạt mục tiêu gây quỹ để giải ngân",
        };
      }
    }

    // 3. Pay out inside a transaction
    const result = await prisma.$transaction(async (tx: any) => {
      const now = new Date();

      // Update accountingAmount for every valid pledge that is still held
      const pendingPledges = await tx.pledges.findMany({
        where: {
          campaignId: campaign.id,
          status: "SUCCESS",
          refundStatus: "NO_REFUND",
          accountingAmount: { lte: 0 },
          accountingReversedAt: null,
          NOT: {
            fulfillmentStatus: { in: ["DELIVERY_FAILED", "CANCELED", "RETURNED"] },
          },
        },
        select: {
          id: true,
          amount: true,
          orderTotalAmount: true,
          isCashOnDelivery: true,
        },
      });

      for (const p of pendingPledges) {
        const amt = p.isCashOnDelivery && Number(p.orderTotalAmount) > 0
          ? p.orderTotalAmount
          : p.amount;

        await tx.pledges.update({
          where: { id: p.id },
          data: {
            accountingAmount: amt,
            paidAmount: amt,
            remainingAmount: 0,
            updatedAt: now,
          },
        });
      }

      // Recalculate the campaign total from pledges already recorded in accounting
      const totalRaised = await recalculateCampaignAmount(tx, campaign.id);

      // Update closedAmount and the fund close date
      await tx.campaigns.update({
        where: { id: campaign.id },
        data: {
          closedAmount: totalRaised,
          updatedAt: now,
        },
      });

      return {
        totalRaised: Number(totalRaised),
        releasedCount: pendingPledges.length,
      };
    });

    return {
      success: true,
      totalRaised: result.totalRaised,
      releasedCount: result.releasedCount,
    };
  } catch (error: any) {
    console.error("[ESCROW_ERROR]", error);
    return { success: false, error: error?.message || error };
  }
}
