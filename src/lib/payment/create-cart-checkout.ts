import { NextRequest, NextResponse } from "next/server";
import { Prisma, prisma } from "@/lib/prisma";
import { resolveCheckoutTarget } from "@/lib/payment/resolve-checkout";
import { computePledgeCharge, isValidInternalEmail, MIN_DONATION_AMOUNT } from "@/lib/payment/pledge-charge";
import { validateRewardCheckout } from "@/lib/payment/validate-reward-checkout";
import { buildTransferContent, getEscrowBankAccount } from "@/lib/payment/escrow-account";
import { loadMemberGates, memberDiscountPercent, memberHasBenefit } from "@/lib/membership-benefits";
import { payableAfterMemberDiscount } from "@/lib/membership-benefit-catalog";
import {
  attachCartShipping,
  cartCodAllowed,
  cartExpressFee,
  normalizeCartLines,
  sumChargeAmounts,
} from "@/lib/payment/cart-group";
import { simulationApplies } from "@/lib/payment/simulate-checkout";
import { parseAddressLine } from "@/lib/vn-address";
import { publicBaseUrlFromRequest } from "@/lib/seo";

function getBaseUrl(request: NextRequest) {
  return publicBaseUrlFromRequest(request);
}

function isUniqueConflict(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && (error as { code: string }).code === "P2002";
}

export async function POST(request: NextRequest) {
  try {
    const { auth } = await import("@/lib/auth");
    const session = await auth();
    const userId = session?.user?.id || null;
    if (!userId || !session?.user) {
      return NextResponse.json({
        error: "Sign in to pay for the whole cart",
        code: "REWARD_LOGIN_REQUIRED",
      }, { status: 401 });
    }

    const body = await request.json();
    if (typeof body.paymentMethodId === "string" && body.paymentMethodId.trim()) {
      return NextResponse.json({
        error: "The platform does not link wallets or cards. Please transfer to the escrow bank account.",
        code: "ESCROW_BANK_ONLY",
      }, { status: 400 });
    }
    if (body.paymentMethod !== "ONLINE" && body.paymentMethod !== "COD") {
      return NextResponse.json({ error: "Invalid payment method" }, { status: 400 });
    }
    const paymentMethod = body.paymentMethod as "ONLINE" | "COD";
    const physicalShipping = body.shippingMethod === "EXPRESS" || body.physicalShipping === "EXPRESS" ? "EXPRESS" : "STANDARD";
    const digitalShipping = body.digitalShipping === "DOWNLOAD" ? "DOWNLOAD" : "EMAIL";
    const requested = normalizeCartLines(body.items);
    if (!requested.ok) return NextResponse.json({ error: requested.error }, { status: 400 });

    const email = (session.user?.email || "").trim().toLowerCase();
    if (!isValidInternalEmail(email)) {
      return NextResponse.json({ error: "Account needs a valid email to receive order confirmation" }, { status: 400 });
    }
    const shippingAddress = typeof body.shippingAddress === "string" ? body.shippingAddress.trim() : "";
    const sessionAddress = ((session.user as { shippingAddress?: string } | undefined)?.shippingAddress || "").trim();
    const chosenAddress = shippingAddress || sessionAddress;
    const finalShippingAddress = chosenAddress || null;
    const isAnonymous = body.isAnonymous === true;
    const displayName = isAnonymous
      ? "Anonymous user"
      : (session.user?.name || "Customer").trim().slice(0, 120) || "Customer";
    const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      || request.headers.get("x-real-ip")
      || "unknown";

    const resolved = await Promise.all(requested.lines.map(async (line) => ({
      line,
      target: await resolveCheckoutTarget({ campaignId: line.campaignId, rewardId: line.rewardId }),
    })));
    for (const row of resolved) {
      if (!row.target.ok) return NextResponse.json({ error: row.target.error }, { status: row.target.status });
      if (!row.target.reward) {
        return NextResponse.json({ error: "Cart pays for products only, not support without a reward" }, { status: 400 });
      }
    }

    const rewardIds = resolved.map((row) => row.target.ok ? row.target.reward!.id : "");
    const sellers = await prisma.rewards.findMany({
      where: { id: { in: rewardIds } },
      select: {
        id: true,
        campaigns: { select: { creatorId: true } },
        projects: { select: { creatorId: true } },
      },
    });
    const sellerByReward = new Map(sellers.map((row) => [row.id, row.campaigns?.creatorId || row.projects?.creatorId || null]));
    const gates = await loadMemberGates("rewards", rewardIds);
    const discountBySeller = new Map<string, number>();
    const priced: Array<{
      reward: NonNullable<Extract<typeof resolved[number]["target"], { ok: true }>["reward"]>;
      pledgeCampaignId: string | null;
      quantity: number;
      shippingMethod: "STANDARD" | "EXPRESS" | "EMAIL" | "DOWNLOAD";
      charge: ReturnType<typeof computePledgeCharge>;
    }> = [];

    for (const row of resolved) {
      if (!row.target.ok || !row.target.reward) continue;
      const reward = row.target.reward;
      const sellerId = sellerByReward.get(reward.id) || null;
      const listMin = Math.round(Number(reward.minAmount));
      if (!Number.isFinite(listMin) || listMin <= 0) {
        return NextResponse.json({ error: `Giá của "${reward.title}" không hợp lệ` }, { status: 400 });
      }
      let payable = listMin;
      let rewardForCheck = reward;
      if (sellerId && userId !== sellerId) {
        if (gates.get(reward.id) === "PRODUCT" && !(await memberHasBenefit(userId, sellerId, "PRODUCT"))) {
          return NextResponse.json({ error: `Only members can buy "${reward.title}"` }, { status: 403 });
        }
        let percent = discountBySeller.get(sellerId);
        if (percent === undefined) {
          percent = await memberDiscountPercent(userId, sellerId);
          discountBySeller.set(sellerId, percent);
        }
        if (percent > 0) {
          payable = payableAfterMemberDiscount(listMin, listMin, percent, MIN_DONATION_AMOUNT);
          rewardForCheck = {
            ...reward,
            minAmount: payableAfterMemberDiscount(listMin, listMin, percent, MIN_DONATION_AMOUNT),
          };
        }
      }
      const shippingMethod = reward.fulfillmentType === "PHYSICAL" ? physicalShipping : digitalShipping;
      const check = validateRewardCheckout({
        reward: rewardForCheck,
        amount: payable,
        quantity: row.line.quantity,
        shippingMethod,
        paymentMethod,
        shippingAddress: finalShippingAddress || "",
        sessionShippingAddress: sessionAddress,
      });
      if (!check.ok) return NextResponse.json({ error: `${reward.title}: ${check.error}` }, { status: check.status });
      const charge = computePledgeCharge({
        amount: payable,
        quantity: row.line.quantity,
        paymentMethod,
        platformTipPercent: 0,
        reward,
        shippingMethod: reward.fulfillmentType === "PHYSICAL" ? "STANDARD" : shippingMethod,
        feeRate: row.target.feeRate,
      });
      priced.push({
        reward,
        pledgeCampaignId: row.target.pledgeCampaignId,
        quantity: row.line.quantity,
        shippingMethod,
        charge,
      });
    }

    priced.sort((a, b) => a.reward.id.localeCompare(b.reward.id));
    if (!priced.length) return NextResponse.json({ error: "Empty cart" }, { status: 400 });
    if (paymentMethod === "COD" && !cartCodAllowed(priced.map((line) => line.reward))) {
      return NextResponse.json({
        error: "Whole-cart COD only when every item is an in-stock physical product. Digital items or pre-orders need a bank transfer.",
      }, { status: 400 });
    }
    const anyPhysical = priced.some((line) => line.reward.fulfillmentType === "PHYSICAL");
    if (anyPhysical && !finalShippingAddress) {
      return NextResponse.json({ error: "Please enter a shipping address" }, { status: 400 });
    }
    const parsedAddress = anyPhysical ? parseAddressLine(finalShippingAddress) : null;
    if (parsedAddress && !parsedAddress.ok) {
      return NextResponse.json({ error: parsedAddress.error }, { status: 400 });
    }
    const shippingLine = parsedAddress && parsedAddress.ok ? parsedAddress.line : null;

    const fee = cartExpressFee(anyPhysical, physicalShipping);
    const physicalIndex = priced.findIndex((line) => line.reward.fulfillmentType === "PHYSICAL");
    const charges = attachCartShipping(priced.map((line) => ({
      ...line.charge,
      orderTotalAmount: line.charge.totalAmount,
    })), fee, physicalIndex);
    const groupId = crypto.randomUUID();
    const transferContent = buildTransferContent(groupId);
    const transferCode = transferContent.replace(/\s/g, "");
    const now = new Date();
    const online = paymentMethod === "ONLINE";

    const created = await prisma.$transaction(async (tx) => {
      const pledges = [];
      for (let index = 0; index < priced.length; index += 1) {
        const line = priced[index];
        const charge = charges[index];
        let stockReserved = false;
        if (line.reward.stock !== null) {
          const stockUpdate = await tx.rewards.updateMany({
            where: { id: line.reward.id, isActive: true, stock: { gte: line.quantity } },
            data: { stock: { decrement: line.quantity }, updatedAt: now },
          });
          if (stockUpdate.count !== 1) {
            throw new Error(`"${line.reward.title}" just went out of stock. Please try again`);
          }
          stockReserved = true;
        }
        pledges.push(await tx.pledges.create({
          data: {
            id: crypto.randomUUID(),
            userId,
            campaignId: line.pledgeCampaignId,
            rewardId: line.reward.id,
            amount: new Prisma.Decimal(charge.baseAmount),
            tipAmount: new Prisma.Decimal(charge.tipAmount),
            vatAmount: new Prisma.Decimal(charge.vatAmount),
            platformFee: new Prisma.Decimal(charge.platformFee),
            totalAmount: new Prisma.Decimal(charge.totalAmount),
            depositAmount: new Prisma.Decimal(online ? charge.depositAmount : 0),
            chargeAmount: new Prisma.Decimal(charge.chargeAmount),
            orderTotalAmount: new Prisma.Decimal(charge.orderTotalAmount),
            remainingAmount: new Prisma.Decimal(online ? charge.remainingAmount : 0),
            paidAmount: new Prisma.Decimal(0),
            accountingAmount: new Prisma.Decimal(0),
            email,
            displayName,
            shippingAddress: line.reward.fulfillmentType === "PHYSICAL" ? shippingLine : null,
            shippingMethod: line.shippingMethod,
            shippingFee: new Prisma.Decimal(charge.shippingFee),
            isAnonymous,
            quantity: line.quantity,
            isCashOnDelivery: !online,
            stockReserved,
            fulfillmentType: line.reward.fulfillmentType as any,
            fulfillmentStatus: online ? "AWAITING_PAYMENT" : "PROCESSING",
            ipAddress,
            paymentProvider: online ? "BANK_ESCROW" : "COD",
            transactionId: `${online ? "ESCROW" : "COD"}-${transferCode}-${crypto.randomUUID()}`,
            status: "PENDING",
            checkoutGroupId: groupId,
            transferCode: online ? (index === 0 ? transferCode : `${transferCode}_${index}`) : null,
            updatedAt: now,
          },
        }));
      }
      return pledges;
    });

    const chargeAmount = sumChargeAmounts(charges);
    const anchor = created[0];
    const simulating = await simulationApplies(session?.user);
    if (!online) {
      return NextResponse.json({
        message: "COD order recorded for the whole cart. Pay once on delivery.",
        pledgeId: anchor.id,
        checkoutGroupId: groupId,
        lineCount: created.length,
        status: "PENDING",
        paymentProvider: "COD",
        ...(simulating ? { paymentUrl: `/thanh-toan/chuyen-khoan?pledge=${encodeURIComponent(anchor.id)}` } : {}),
        confirmationUrl: `/payment-success?status=cod&ref=${encodeURIComponent(anchor.transactionId)}`,
        chargeAmount,
      });
    }

    const escrow = await getEscrowBankAccount();
    return NextResponse.json({
      message: "One transfer for the whole cart into the intermediary account.",
      pledgeId: anchor.id,
      checkoutGroupId: groupId,
      lineCount: created.length,
      paymentUrl: `${getBaseUrl(request)}/thanh-toan/chuyen-khoan?pledge=${encodeURIComponent(anchor.id)}`,
      paymentProvider: "BANK_ESCROW",
      transfer: {
        bankName: escrow.bankName,
        accountNumber: escrow.accountNumber,
        accountHolder: escrow.accountHolder,
        content: transferContent,
        amount: chargeAmount,
      },
      chargeAmount,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("out of stock")) {
      return NextResponse.json({ error: message }, { status: 409 });
    }
    if (isUniqueConflict(error)) {
      return NextResponse.json({ error: "Could not create the transfer code, please try again" }, { status: 409 });
    }
    console.error("[CART_CHECKOUT] Request failed", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "System error while creating the cart order" }, { status: 500 });
  }
}
