import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const MEDIA_URL_PATTERN = /^https?:\/\//i;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ rewardId: string }> },
) {
  try {
    const { rewardId } = await context.params;
    const reward = await prisma.rewards.findUnique({
      where: { id: rewardId },
      select: { id: true },
    });

    if (!reward) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const reviews = await prisma.product_reviews.findMany({
      where: { rewardId },
      include: { users: { select: { name: true, avatar: true } } },
      orderBy: { createdAt: "desc" },
    });

    const session = await auth();
    const userId = session?.user?.id;
    let eligibility = {
      isLoggedIn: Boolean(userId),
      canConfirmReceipt: false,
      canReview: false,
      hasReviewed: false,
    };

    if (userId) {
      const pledge = await prisma.pledges.findFirst({
        where: { rewardId, userId, status: "SUCCESS" },
        select: { id: true, receivedAt: true, product_reviews: { select: { id: true } } },
        orderBy: { createdAt: "desc" },
      });
      const hasReviewed = Boolean(pledge?.product_reviews);
      eligibility = {
        isLoggedIn: true,
        canConfirmReceipt: Boolean(pledge && !pledge.receivedAt),
        canReview: Boolean(pledge?.receivedAt && !hasReviewed),
        hasReviewed,
      };
    }

    return NextResponse.json({ reviews, eligibility });
  } catch (error) {
    console.error("[PRODUCT_REVIEWS_GET_ERROR]", error);
    return NextResponse.json({ error: "Could not load product reviews" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ rewardId: string }> },
) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Please log in to leave a review" }, { status: 401 });
    }

    const { rewardId } = await context.params;
    const body = await request.json();
    const rating = Number(body.rating);
    const comment = typeof body.comment === "string" ? body.comment.trim() : "";
    const mediaUrls = Array.isArray(body.mediaUrls) ? body.mediaUrls.filter((url: unknown): url is string => typeof url === "string") : [];

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Star rating must be from 1 to 5" }, { status: 400 });
    }
    if (comment.length < 5 || comment.length > 2000) {
      return NextResponse.json({ error: "A comment must be 5 to 2,000 characters" }, { status: 400 });
    }
    if (mediaUrls.length > 6 || mediaUrls.some((url: string) => !MEDIA_URL_PATTERN.test(url))) {
      return NextResponse.json({ error: "Up to 6 valid photos or videos" }, { status: 400 });
    }

    const pledge = await prisma.pledges.findFirst({
      where: { rewardId, userId, status: "SUCCESS", receivedAt: { not: null } },
      select: { id: true },
    });
    if (!pledge) {
      return NextResponse.json({ error: "You can leave a review only after you receive the order" }, { status: 403 });
    }

    const existing = await prisma.product_reviews.findUnique({ where: { pledgeId: pledge.id } });
    if (existing) {
      return NextResponse.json({ error: "You already reviewed this product" }, { status: 409 });
    }

    const review = await prisma.product_reviews.create({
      data: {
        id: crypto.randomUUID(),
        rewardId,
        pledgeId: pledge.id,
        userId,
        rating,
        comment,
        mediaUrls,
        updatedAt: new Date(),
      },
      include: { users: { select: { name: true, avatar: true } } },
    });

    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    console.error("[PRODUCT_REVIEWS_POST_ERROR]", error);
    return NextResponse.json({ error: "Could not submit the review" }, { status: 500 });
  }
}
