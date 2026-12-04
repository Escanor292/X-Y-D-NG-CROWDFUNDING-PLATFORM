import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assertCleanContent } from "@/lib/moderation";

const MAX_COMMENT = 300;
const COOLDOWN_MS = 5_000;

/** Chấp nhận cả id lẫn slug để component gọi kiểu nào cũng đúng. */
async function resolveCampaign(key: string) {
  return prisma.campaigns.findFirst({
    where: { OR: [{ id: key }, { slug: key }] },
    select: { id: true },
  });
}

/** Bảng tin của buổi live: bình luận mới nhất + các khoản ủng hộ đã vào sổ. */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const campaign = await resolveCampaign(slug);
  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }
  const campaignId = campaign.id;

  const [comments, donations] = await Promise.all([
    prisma.campaign_comments.findMany({
      where: { campaignId, isDeleted: false, status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      take: 40,
      select: { id: true, userName: true, userAvatar: true, content: true, createdAt: true },
    }),
    prisma.pledges.findMany({
      where: { campaignId, status: "SUCCESS" },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        displayName: true,
        isAnonymous: true,
        amount: true,
        createdAt: true,
        rewards: { select: { title: true } },
      },
    }),
  ]);

  return NextResponse.json(
    {
      comments: comments
        .reverse()
        .map((row) => ({
          id: row.id,
          name: row.userName,
          avatar: row.userAvatar,
          content: row.content,
          createdAt: row.createdAt.toISOString(),
        })),
      donations: donations.map((row) => ({
        id: row.id,
        // Người ủng hộ chọn ẩn danh thì tên không rời khỏi server.
        name: row.isAnonymous ? "Nhà hảo tâm ẩn danh" : row.displayName,
        amount: Number(row.amount),
        rewardTitle: row.rewards?.title || null,
        createdAt: row.createdAt.toISOString(),
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Gửi bình luận trong buổi live. */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Đăng nhập để bình luận" }, { status: 401 });
  }

  const { slug } = await context.params;
  const campaign = await resolveCampaign(slug);
  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }
  const campaignId = campaign.id;

  const body = await request.json().catch(() => ({}));
  const content = String(body.content || "").replace(/\s+/g, " ").trim().slice(0, MAX_COMMENT);
  if (content.length < 2) {
    return NextResponse.json({ error: "Bình luận quá ngắn" }, { status: 400 });
  }

  try {
    await assertCleanContent([content]);
  } catch (error) {
    const status = (error as { status?: number }).status || 400;
    return NextResponse.json({ error: (error as Error).message }, { status });
  }

  const recent = await prisma.campaign_comments.findFirst({
    where: { campaignId, userId, createdAt: { gt: new Date(Date.now() - COOLDOWN_MS) } },
    select: { id: true },
  });
  if (recent) {
    return NextResponse.json({ error: "Chậm một chút, bạn vừa gửi bình luận" }, { status: 429 });
  }

  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: { name: true, displayName: true, avatar: true },
  });

  const comment = await prisma.campaign_comments.create({
    data: {
      id: crypto.randomUUID(),
      campaignId,
      userId,
      userName: user?.displayName || user?.name || "Người ủng hộ",
      userAvatar: user?.avatar || null,
      content,
      status: "APPROVED",
      updatedAt: new Date(),
    },
    select: { id: true, userName: true, userAvatar: true, content: true, createdAt: true },
  });

  return NextResponse.json(
    {
      comment: {
        id: comment.id,
        name: comment.userName,
        avatar: comment.userAvatar,
        content: comment.content,
        createdAt: comment.createdAt.toISOString(),
      },
    },
    { status: 201 },
  );
}
