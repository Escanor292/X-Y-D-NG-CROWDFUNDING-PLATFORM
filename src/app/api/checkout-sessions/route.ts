import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const ALLOWED_METHODS = ["ONLINE", "COD"] as const;
type CheckoutMethod = (typeof ALLOWED_METHODS)[number];

function safeReturnPath(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }
  return value.slice(0, 500);
}

export async function POST(request: NextRequest) {
  try {
    const { auth } = await import("@/lib/auth");
    const session = await auth();
    const body = await request.json();
    const {
      campaignId,
      rewardId,
      amount,
      platformTipPercent = 0,
      isAnonymous = false,
      displayName,
      guestEmail,
      shippingAddress,
      paymentMethod = "ONLINE",
      paymentMethodId,
      savePaymentMethod = false,
      quantity = 1,
      shippingMethod = "STANDARD",
      returnPath,
    } = body;

    const amountNumber = Number(amount);
    const tipPercentNumber = Number(platformTipPercent);
    const quantityNumber = Number(quantity);
    const allowedShippingMethods = ["STANDARD", "EXPRESS", "EMAIL", "DOWNLOAD"];

    if (!Number.isInteger(quantityNumber) || quantityNumber < 1 || quantityNumber > 99 || !allowedShippingMethods.includes(shippingMethod)) {
      return NextResponse.json({ error: "Invalid quantity or delivery method" }, { status: 400 });
    }

    if (!campaignId || !Number.isFinite(amountNumber) || amountNumber < 50_000) {
      return NextResponse.json({ error: "Invalid checkout details or amount" }, { status: 400 });
    }

    if (!ALLOWED_METHODS.includes(paymentMethod as CheckoutMethod)) {
      return NextResponse.json({ error: "Invalid payment method" }, { status: 400 });
    }

    const campaign = await prisma.campaigns.findUnique({
      where: { id: String(campaignId), status: "ACTIVE" },
      select: { id: true },
    });

    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    let reward: { id: string; campaignId: string | null; availability: "AVAILABLE" | "DEVELOPMENT"; isPreorder: boolean; stock: number | null } | null = null;
    if (rewardId) {
      reward = (await prisma.rewards.findUnique({
        where: { id: String(rewardId), isActive: true },
        select: { id: true, campaignId: true, availability: true, isPreorder: true, stock: true },
      })) as any;
      if (!reward || reward.campaignId !== campaign.id) {
        return NextResponse.json({ error: "Reward does not belong to this campaign" }, { status: 400 });
      }
      if (reward.stock !== null && reward.stock <= 0) {
        return NextResponse.json({ error: "Reward is out of stock" }, { status: 409 });
      }
      if (paymentMethod === "COD" && reward.availability !== "AVAILABLE" && !reward.isPreorder) {
        return NextResponse.json({ error: "COD usually applies only to in-stock products; pre-orders require a deposit upfront" }, { status: 400 });
      }
    }

    const tipPercent = Number.isFinite(tipPercentNumber)
      ? Math.min(Math.max(tipPercentNumber, 0), 1000)
      : 0;
    const returnPathValue = safeReturnPath(returnPath);
    const payload = {
      amount: amountNumber,
      quantity: quantityNumber,
      shippingMethod,
      platformTipPercent: tipPercent,
      isAnonymous: Boolean(isAnonymous),
      displayName: typeof displayName === "string" ? displayName.slice(0, 120) : null,
      guestEmail: typeof guestEmail === "string" ? guestEmail.slice(0, 254) : null,
      shippingAddress: typeof shippingAddress === "string" ? shippingAddress.slice(0, 1000) : null,
      paymentMethod,
      paymentMethodId: typeof paymentMethodId === "string" ? paymentMethodId.slice(0, 100) : null,
      savePaymentMethod: Boolean(savePaymentMethod),
    };

    const checkoutSession = await prisma.checkout_sessions.create({
      data: {
        userId: session?.user?.id || null,
        campaignId: campaign.id,
        rewardId: reward?.id || null,
        payload: JSON.stringify(payload),
        returnPath: returnPathValue,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        updatedAt: new Date(),
      },
      select: { id: true, expiresAt: true, returnPath: true },
    });

    const callbackUrl = `${checkoutSession.returnPath}${checkoutSession.returnPath.includes("?") ? "&" : "?"}checkoutSessionId=${encodeURIComponent(checkoutSession.id)}`;
    const loginUrl = session?.user?.id
      ? null
      : `/auth/login?callbackUrl=${encodeURIComponent(callbackUrl)}`;

    return NextResponse.json({
      checkoutSessionId: checkoutSession.id,
      expiresAt: checkoutSession.expiresAt,
      returnPath: checkoutSession.returnPath,
      requiresLogin: !session?.user?.id,
      loginUrl,
      message: session?.user?.id
        ? "Checkout session created"
        : "Please log in to continue checkout and link a payment method",
    });
  } catch (error) {
    console.error("[CHECKOUT_SESSION] ERROR:", error);
    return NextResponse.json({ error: "Could not create the payment session" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { auth } = await import("@/lib/auth");
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Please log in to restore checkout" }, { status: 401 });
    }

    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing checkout session ID" }, { status: 400 });
    }

    const checkoutSession = await prisma.checkout_sessions.findUnique({ where: { id } });
    if (!checkoutSession || checkoutSession.expiresAt < new Date()) {
      return NextResponse.json({ error: "Payment session has expired or does not exist" }, { status: 404 });
    }

    if (checkoutSession.userId && checkoutSession.userId !== userId) {
      return NextResponse.json({ error: "No access to this checkout session" }, { status: 403 });
    }

    const claimedSession = checkoutSession.userId
      ? checkoutSession
      : await prisma.checkout_sessions.update({
          where: { id: checkoutSession.id },
          data: { userId, updatedAt: new Date() },
        });

    return NextResponse.json({
      checkoutSessionId: claimedSession.id,
      payload: claimedSession.payload,
      campaignId: claimedSession.campaignId,
      rewardId: claimedSession.rewardId,
      returnPath: claimedSession.returnPath,
      expiresAt: claimedSession.expiresAt,
    });
  } catch (error) {
    console.error("[CHECKOUT_SESSION_GET] ERROR:", error);
    return NextResponse.json({ error: "Could not restore the payment session" }, { status: 500 });
  }
}
