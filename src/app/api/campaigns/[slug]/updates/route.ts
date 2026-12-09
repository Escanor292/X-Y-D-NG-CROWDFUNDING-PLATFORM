import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { persistRichText, RichTextValidationError } from "@/lib/editor/persist";
import { queryRaw } from "@/lib/sql/raw";
import { asStringList, jsonTagContains } from "@/lib/campaign-helpers";
import { LIVE_PLEDGE } from "@/lib/money-buckets";
import { notificationService } from "@/services/db/notification.service";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const tag = searchParams.get("tag") || "";

    const campaign = await prisma.campaigns.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
      select: { id: true }
    });

    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    const where: any = { campaignId: campaign.id };

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { content: { contains: search } }
      ];
    }

    if (tag) {
      const token = jsonTagContains(tag);
      if (token.length > 2) where.tags = { contains: token };
    }

    const updates = await prisma.campaign_updates.findMany({
      where,
      orderBy: [
        { isPinned: "desc" },
        { createdAt: "desc" }
      ]
    });

    return NextResponse.json(updates.map((update) => ({ ...update, tags: asStringList(update.tags) })));
  } catch (error: any) {
    console.error("[UPDATES_GET_ERROR]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { slug } = await context.params;
    const { title, content, imageUrl, tags, isPinned } = await req.json();

    const campaign = await prisma.campaigns.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
      select: { id: true, creatorId: true, title: true, slug: true }
    });

    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    if (campaign.creatorId !== (session.user as any).id) {
      return NextResponse.json({ error: "You don't have permission to post updates for this project" }, { status: 403 });
    }

    let safeContent = "";
    try {
      safeContent = persistRichText(content || "");
    } catch (error) {
      if (error instanceof RichTextValidationError) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      throw error;
    }

    const update = await prisma.campaign_updates.create({
      data: {
        id: crypto.randomUUID(),
        campaignId: campaign.id,
        title,
        content: safeContent,
        imageUrl,
        tags: JSON.stringify(tags || []),
        isPinned: isPinned || false,
      }
    });

    // Báo cho toàn bộ người đã ủng hộ thành công chiến dịch này (thông báo trong app + email).
    try {
      const backerRows = await prisma.pledges.findMany({
        where: { ...LIVE_PLEDGE, campaignId: campaign.id, userId: { not: null } },
        select: { userId: true },
        distinct: ["userId"],
      });
      const backerIds = backerRows
        .map((row) => row.userId)
        .filter((userId): userId is string => Boolean(userId));

      if (backerIds.length > 0) {
        notificationService.sendBulk(backerIds, {
          type: "CAMPAIGN_UPDATE",
          title: `Cập nhật mới: “${title || campaign.title}”`,
          message: `Chủ dự án vừa đăng bài cập nhật tiến độ cho chiến dịch “${campaign.title}”.`,
          payload: { href: `/campaigns/${campaign.slug}`, campaignId: campaign.id },
        });
      }
    } catch (notifyError) {
      console.warn("[CAMPAIGN_UPDATE_NOTIFY]", notifyError);
    }

    return NextResponse.json(update);
  } catch (error: any) {
    console.error("[UPDATES_POST_ERROR]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
