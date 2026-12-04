import { NextRequest, NextResponse } from "next/server";
import { resolveCheckoutTarget } from "@/lib/payment/resolve-checkout";
import { computePledgeCharge, isValidInternalEmail, MIN_DONATION_AMOUNT } from "@/lib/payment/pledge-charge";
import { parseAddressLine } from "@/lib/vn-address";
import { validateRewardCheckout } from "@/lib/payment/validate-reward-checkout";
import { simulationApplies } from "@/lib/payment/simulate-checkout";
import { createCodPledge } from "@/lib/payment/create-cod-pledge";
import { createEscrowPledge } from "@/lib/payment/create-escrow-pledge";
import { prisma } from "@/lib/prisma";
import { loadMemberGate, memberDiscountPercent, memberHasBenefit } from "@/lib/membership-benefits";
import { payableAfterMemberDiscount } from "@/lib/membership-benefit-catalog";
import { publicBaseUrlFromRequest } from "@/lib/seo";

function getBaseUrl(request: NextRequest) {
  return publicBaseUrlFromRequest(request);
}

export async function POST(request: NextRequest) {
  try {
    const { auth } = await import("@/lib/auth");
    const session = await auth();
    const body = await request.json();

    const campaignId = typeof body.campaignId === "string" ? body.campaignId.trim() : "";
    const rewardId = typeof body.rewardId === "string" && body.rewardId.trim() ? body.rewardId.trim() : null;
    const amount = typeof body.amount === "number" ? body.amount : Number(body.amount);
    const platformTipPercent = typeof body.platformTipPercent === "number"
      ? body.platformTipPercent
      : Number(body.platformTipPercent || 0);
    const paymentMethod = body.paymentMethod;
    const paymentMethodId = typeof body.paymentMethodId === "string" && body.paymentMethodId.trim()
      ? body.paymentMethodId.trim()
      : null;
    const quantity = Number.isInteger(body.quantity) ? body.quantity : 1;
    const isAnonymous = body.isAnonymous === true;
    const displayName = typeof body.displayName === "string" ? body.displayName.trim().slice(0, 120) : "";
    const guestEmail = typeof body.guestEmail === "string" ? body.guestEmail.trim().slice(0, 254) : "";
    const shippingAddress = typeof body.shippingAddress === "string" ? body.shippingAddress.trim() : "";
    const shippingMethod = typeof body.shippingMethod === "string" ? body.shippingMethod.trim().toUpperCase() : "STANDARD";
    let payable = amount;

    if ((!campaignId && !rewardId) || !Number.isFinite(amount) || amount < MIN_DONATION_AMOUNT || !Number.isInteger(amount)) {
      return NextResponse.json({ error: "Missing information or invalid amount" }, { status: 400 });
    }
    if (paymentMethod !== "ONLINE" && paymentMethod !== "COD") {
      return NextResponse.json({ error: "Invalid payment method" }, { status: 400 });
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return NextResponse.json({ error: "Invalid product quantity" }, { status: 400 });
    }

    const target = await resolveCheckoutTarget({ campaignId, rewardId });
    if (!target.ok) return NextResponse.json({ error: target.error }, { status: target.status });

    const { reward, bucket } = target;
    const pledgeCampaignId = target.pledgeCampaignId;
    let rewardForCheck = reward;

    if (reward) {
      const seller = await prisma.rewards.findUnique({
        where: { id: reward.id },
        select: {
          campaigns: { select: { creatorId: true } },
          projects: { select: { creatorId: true } },
        },
      });
      const sellerId = seller?.campaigns?.creatorId || seller?.projects?.creatorId || null;
      const viewerId = session?.user?.id || null;
      if (sellerId && viewerId !== sellerId) {
        const gate = await loadMemberGate("rewards", reward.id);
        if (gate === "PRODUCT" && !(viewerId && await memberHasBenefit(viewerId, sellerId, "PRODUCT"))) {
          return NextResponse.json({ error: "Only members can buy this product" }, { status: 403 });
        }
        if (viewerId) {
          const percent = await memberDiscountPercent(viewerId, sellerId);
          if (percent > 0) {
            payable = payableAfterMemberDiscount(amount, Number(reward.minAmount), percent, MIN_DONATION_AMOUNT);
            rewardForCheck = { ...reward, minAmount: payableAfterMemberDiscount(Number(reward.minAmount), Number(reward.minAmount), percent, MIN_DONATION_AMOUNT) };
          }
        }
      }
    }

    if (reward && !session?.user?.id) {
      return NextResponse.json({
        error: "Log in to order a reward, enter an address, or receive it in your Library",
        code: "REWARD_LOGIN_REQUIRED",
      }, { status: 401 });
    }

    if (reward) {
      const check = validateRewardCheckout({
        reward: rewardForCheck || reward,
        amount: payable,
        quantity,
        shippingMethod,
        paymentMethod,
        shippingAddress,
        sessionShippingAddress: (session?.user as { shippingAddress?: string } | undefined)?.shippingAddress,
      });
      if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
    }

    const authenticatedEmail = session?.user?.email?.trim() || "";
    const finalEmail = (authenticatedEmail || guestEmail).trim().toLowerCase();
    if (!isValidInternalEmail(finalEmail)) {
      return NextResponse.json({
        error: reward ? "Please provide a valid email to receive the order confirmation" : "Please enter an email to receive your donation certificate",
      }, { status: 400 });
    }

    if (paymentMethodId) {
      return NextResponse.json({
        error: "The platform does not link wallets or cards. Please transfer to the escrow bank account.",
        code: "ESCROW_BANK_ONLY",
      }, { status: 400 });
    }

    const charge = computePledgeCharge({
      amount: payable,
      quantity,
      paymentMethod,
      platformTipPercent,
      reward,
      shippingMethod,
      feeRate: target.feeRate,
    });
    const finalDisplayName = isAnonymous ? "Anonymous user" : (displayName || session?.user?.name || "Customer");
    const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      || request.headers.get("x-real-ip")
      || "unknown";
    const chosenShippingAddress = reward?.fulfillmentType === "PHYSICAL"
      ? (shippingAddress || ((session?.user as { shippingAddress?: string } | undefined)?.shippingAddress ?? ""))
      : "";
    const parsedShippingAddress = reward?.fulfillmentType === "PHYSICAL" ? parseAddressLine(chosenShippingAddress) : null;
    if (parsedShippingAddress && !parsedShippingAddress.ok) {
      return NextResponse.json({ error: parsedShippingAddress.error }, { status: 400 });
    }
    const finalShippingAddress = parsedShippingAddress && parsedShippingAddress.ok ? parsedShippingAddress.line : null;
    const now = new Date();
    const userId = session?.user?.id || null;

    if (paymentMethod === "COD" && !charge.isPreorder) {
      if (!reward) {
        return NextResponse.json({ error: "COD applies only to in-stock physical products" }, { status: 400 });
      }
      try {
        const pledge = await createCodPledge({
          userId,
          pledgeCampaignId,
          reward,
          quantity,
          charge,
          email: finalEmail,
          displayName: finalDisplayName,
          shippingAddress: finalShippingAddress,
          shippingMethod,
          isAnonymous,
          ipAddress,
          now,
        });
        const simulating = await simulationApplies(session?.user);
        return NextResponse.json({
          message: bucket === "PRODUCT"
            ? "COD order recorded. The amount counts as product sales, not campaign funds raised."
            : "Cash-on-delivery order recorded",
          bucket,
          pledgeId: pledge.id,
          transactionId: pledge.transactionId,
          status: "PENDING",
          paymentProvider: "COD",
          ...(simulating ? { paymentUrl: `/thanh-toan/chuyen-khoan?pledge=${encodeURIComponent(pledge.id)}` } : {}),
          confirmationUrl: `/payment-success?status=cod&ref=${encodeURIComponent(pledge.transactionId)}`,
          isPreorder: false,
          chargeAmount: charge.baseAmount + charge.shippingFee,
          remainingAmount: 0,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Could not create a COD order";
        return NextResponse.json({ error: message }, { status: message.includes("out of stock") ? 409 : 400 });
      }
    }

    const { pledge, transferContent, escrow } = await createEscrowPledge({
      userId,
      pledgeCampaignId,
      reward,
      quantity,
      charge,
      email: finalEmail || null,
      displayName: finalDisplayName,
      shippingAddress: finalShippingAddress,
      shippingMethod,
      isAnonymous,
      isCod: paymentMethod === "COD",
      ipAddress,
      now,
    });

    return NextResponse.json({
      message: bucket === "CAMPAIGN"
        ? "Transfer to the intermediary bank account. The platform holds funds until the campaign closes, then pays out or refunds."
        : "Transfer to the intermediary bank account. The order counts as a product sale, not toward the campaign total.",
      bucket,
      pledgeId: pledge.id,
      paymentUrl: `${getBaseUrl(request)}/thanh-toan/chuyen-khoan?pledge=${encodeURIComponent(pledge.id)}`,
      paymentProvider: "BANK_ESCROW",
      transfer: {
        bankName: escrow.bankName,
        accountNumber: escrow.accountNumber,
        accountHolder: escrow.accountHolder,
        content: transferContent,
        amount: charge.chargeAmount,
      },
      isPreorder: charge.isPreorder,
      chargeAmount: charge.chargeAmount,
      depositAmount: charge.depositAmount,
      remainingAmount: charge.remainingAmount,
    });
  } catch (error) {
    console.error("[PAYMENTS_API] Request failed", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Loi he thong khi tao giao dich" }, { status: 500 });
  }
}
