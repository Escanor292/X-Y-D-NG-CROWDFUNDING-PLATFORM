import prisma from "@/lib/prisma";

const DAY = 24 * 60 * 60 * 1000;
const OPEN_STATUSES = new Set(["ACTIVE", "PENDING_REVIEW", "DRAFT"]);

export async function refreshSampleClocks(now = new Date()) {
  const soon = new Date(now.getTime() + 14 * DAY);
  const freshEnd = new Date(now.getTime() + 45 * DAY);
  const freshStart = new Date(now.getTime() - 7 * DAY);
  const freshDelivery = new Date(now.getTime() + 30 * DAY);

  const campaigns = await prisma.campaigns.findMany({
    where: {
      OR: [
        { title: { contains: "[FIXTURE" } },
        { tags: { contains: '"fixture"' } },
        { slug: "sach-giao-duc-vung-cao" },
        { campaignCode: { startsWith: "FIX-" } },
      ],
    },
    select: { id: true, status: true, startDate: true, endDate: true, closedAt: true },
  });

  let campaignsUpdated = 0;
  let reopened = 0;

  for (const campaign of campaigns) {
    const autoClosed = Boolean(campaign.closedAt) && (campaign.status === "SUCCESS" || campaign.status === "FAILED");
    const stillOpen = OPEN_STATUSES.has(campaign.status);
    const endingSoon = !campaign.endDate || campaign.endDate < soon;
    const startsInFuture = campaign.status === "ACTIVE" && Boolean(campaign.startDate && campaign.startDate > now);
    if (!autoClosed && (!stillOpen || (!endingSoon && !startsInFuture))) continue;

    await prisma.campaigns.update({
      where: { id: campaign.id },
      data: {
        updatedAt: now,
        endDate: freshEnd,
        ...(autoClosed
          ? { status: "ACTIVE", closedAt: null, closedAmount: null, startDate: freshStart }
          : startsInFuture
            ? { startDate: freshStart }
            : {}),
      },
    });
    campaignsUpdated += 1;
    if (autoClosed) reopened += 1;
  }

  const rewards = await prisma.rewards.findMany({
    where: {
      isPreorder: true,
      deliveryDate: { lt: soon },
      OR: [
        { title: { contains: "[FIXTURE" } },
        { campaigns: { title: { contains: "[FIXTURE" } } },
        { campaigns: { tags: { contains: "fixture" } } },
        { campaigns: { slug: "sach-giao-duc-vung-cao" } },
        { campaigns: { campaignCode: { startsWith: "FIX-" } } },
      ],
    },
    select: { id: true },
  });

  if (rewards.length > 0) {
    await prisma.rewards.updateMany({
      where: { id: { in: rewards.map((row) => row.id) } },
      data: { deliveryDate: freshDelivery, updatedAt: now },
    });
  }

  return {
    scanned: campaigns.length,
    campaignsUpdated,
    reopened,
    deliveriesUpdated: rewards.length,
  };
}
