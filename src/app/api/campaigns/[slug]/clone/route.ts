import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { generateUniqueCampaignCode, generateUniqueCampaignSlug } from "@/lib/campaign-utils";

function storedJson(value: unknown, fallback = "[]") {
  if (typeof value === "string") return value;
  if (value == null) return fallback;
  return JSON.stringify(value);
}

export async function POST(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  const isAdmin = (session?.user as { role?: string; isAdmin?: boolean } | undefined)?.role === "ADMIN"
    || (session?.user as { isAdmin?: boolean } | undefined)?.isAdmin === true;
  if (!userId) return NextResponse.json({ error: "Please log in." }, { status: 401 });

  const { slug } = await context.params;
  const source = await prisma.campaigns.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
    include: { rewards: true },
  });
  if (!source) return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
  if (source.creatorId !== userId && !isAdmin) {
    return NextResponse.json({ error: "You don't have permission to duplicate this campaign." }, { status: 403 });
  }

  const now = new Date();
  const endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const title = `${source.title} (copy)`.slice(0, 180);
  const [campaignCode, nextSlug] = await Promise.all([
    generateUniqueCampaignCode(),
    generateUniqueCampaignSlug(title),
  ]);

  const copy = await prisma.campaigns.create({
    data: {
      id: crypto.randomUUID(),
      campaignCode,
      slug: nextSlug,
      title,
      description: source.description,
      longDescription: source.longDescription,
      videoUrl: source.videoUrl,
      imageUrl: source.imageUrl,
      images: storedJson(source.images),
      type: source.type,
      category: source.category,
      tags: storedJson(source.tags),
      fundingModel: source.fundingModel,
      goalAmount: source.goalAmount,
      currentAmount: 0,
      status: "DRAFT",
      startDate: now,
      endDate,
      creatorId: source.creatorId,
      projectId: source.projectId,
      feeRate: source.feeRate,
      updatedAt: now,
      rewards: {
        create: source.rewards.map((reward) => ({
          id: crypto.randomUUID(),
          projectId: reward.projectId,
          title: reward.title,
          description: reward.description,
          deliveryDate: reward.deliveryDate && reward.deliveryDate < now ? endDate : reward.deliveryDate,
          isPreorder: reward.isPreorder,
          onlineDepositPercent: reward.onlineDepositPercent,
          codDepositPercent: reward.codDepositPercent,
          isActive: reward.isActive,
          isIncludedInProject: reward.isIncludedInProject,
          maxQuantity: reward.maxQuantity,
          minAmount: reward.minAmount,
          maxAmount: reward.maxAmount,
          stock: reward.stock,
          productImages: storedJson(reward.productImages),
          productVideo: reward.productVideo,
          availability: reward.availability,
          fulfillmentType: reward.fulfillmentType,
          updatedAt: now,
        })),
      },
    },
    select: { slug: true, id: true, campaignCode: true },
  });

  return NextResponse.json({
    success: true,
    slug: copy.slug,
    id: copy.id,
    campaignCode: copy.campaignCode,
    message: "Draft created. Past funds and orders were not copied.",
  });
}
