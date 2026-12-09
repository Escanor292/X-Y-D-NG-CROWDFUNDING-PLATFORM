import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildTransferContent, buildVietQrImageUrl, getEscrowBankAccount } from "@/lib/payment/escrow-account";
import { isSimulationMode } from "@/lib/platform-settings";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const userId = session?.user?.id || null;

    const body = await req.json();
    const { shippingAddress, paymentMethod = "VIETQR", platformVoucherCode, shopCarts = [] } = body;

    if (!shopCarts.length) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }

    // Collect every rewardId from the shop carts
    const itemRewardIds: string[] = [];
    for (const shop of shopCarts) {
      for (const item of shop.items || []) {
        const rId = item.rewardId || item.id;
        if (rId) itemRewardIds.push(rId);
      }
    }

    if (!itemRewardIds.length) {
      return NextResponse.json({ error: "No valid products in the cart" }, { status: 400 });
    }

    // Load real reward/product info and prices from the database (do NOT trust the client price)
    const dbRewards = await prisma.rewards.findMany({
      where: { id: { in: itemRewardIds } },
      select: {
        id: true,
        title: true,
        minAmount: true,
        stock: true,
        campaignId: true,
        fulfillmentType: true,
        isActive: true,
      },
    });

    const rewardMap = new Map(dbRewards.map((r) => [r.id, r]));

    // Confirm the product exists and check stock
    for (const shop of shopCarts) {
      for (const item of shop.items || []) {
        const rId = item.rewardId || item.id;
        const dbReward = rewardMap.get(rId);
        if (!dbReward) {
          return NextResponse.json({ error: `Product ${rId} does not exist` }, { status: 400 });
        }
        const qty = Math.max(1, Number(item.quantity) || 1);
        if (dbReward.stock !== null && dbReward.stock < qty) {
          return NextResponse.json({
            error: `Sản phẩm "${dbReward.title}" không đủ số lượng tồn kho (còn ${dbReward.stock})`,
          }, { status: 400 });
        }
      }
    }

    const isSim = await isSimulationMode();
    const groupId = crypto.randomUUID();
    const parentOrderCode = `PO-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;

    let grandTotal = 0;
    const subOrdersList = [];
    const orderItemsToCreate: Array<{
      reward: typeof dbRewards[number];
      quantity: number;
      unitPrice: number;
      itemSubtotal: number;
      subOrderCode: string;
      subOrderId: string;
    }> = [];

    // Build sub-orders per shop from the listed DB price
    for (let i = 0; i < shopCarts.length; i++) {
      const shop = shopCarts[i];
      const subOrderId = `so-${crypto.randomUUID().slice(0, 8)}`;
      const subOrderCode = `SO-${parentOrderCode.replace("PO-", "")}-${i + 1}`;

      let shopSubtotal = 0;
      for (const item of shop.items || []) {
        const rId = item.rewardId || item.id;
        const dbReward = rewardMap.get(rId)!;
        const quantity = Math.max(1, Number(item.quantity) || 1);
        const unitPrice = Number(dbReward.minAmount);
        const itemSubtotal = unitPrice * quantity;
        shopSubtotal += itemSubtotal;

        orderItemsToCreate.push({
          reward: dbReward,
          quantity,
          unitPrice,
          itemSubtotal,
          subOrderCode,
          subOrderId,
        });
      }

      const shippingFee = shop.carrierCode === "GHN_EXPRESS" ? 35000 : 22000;
      const shopDiscount = shop.shopVoucherCode ? 10000 : 0;
      const netAmount = Math.max(0, shopSubtotal + shippingFee - shopDiscount);

      grandTotal += netAmount;

      subOrdersList.push({
        subOrderId,
        subOrderCode,
        businessId: shop.businessId || "default-shop",
        businessName: shop.businessName || `Shop ${i + 1}`,
        subtotal: shopSubtotal,
        shippingFee,
        shopDiscount,
        netAmount,
      });
    }

    // Apply a platform-wide voucher if present
    if (platformVoucherCode === "FREESHIPEXTRA" || platformVoucherCode === "FREESHIP") {
      grandTotal = Math.max(0, grandTotal - 22000);
    }

    const escrow = await getEscrowBankAccount();
    const transferContent = buildTransferContent(groupId);
    const qrCodeUrl = buildVietQrImageUrl({
      amount: grandTotal,
      addInfo: transferContent,
      account: escrow,
    });

    const transferCode = parentOrderCode.replace(/\D/g, "") || String(Date.now()).slice(-6);
    const now = new Date();

    // Save the real pledge orders in a database transaction
    await prisma.$transaction(async (tx) => {
      for (let idx = 0; idx < orderItemsToCreate.length; idx++) {
        const item = orderItemsToCreate[idx];
        const pledgeId = crypto.randomUUID();

        // Decrement stock when the product tracks inventory
        if (item.reward.stock !== null) {
          const updated = await tx.rewards.updateMany({
            where: { id: item.reward.id, isActive: true, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity }, updatedAt: now },
          });
          if (updated.count !== 1) {
            throw new Error(`Product "${item.reward.title}" just went out of stock. Please try again`);
          }
        }

        // Create the pledge with status PENDING, checkoutGroupId, and orderCode
        await tx.pledges.create({
          data: {
            id: pledgeId,
            userId,
            campaignId: item.reward.campaignId || null,
            rewardId: item.reward.id,
            displayName: session?.user?.name || "Customer",
            email: session?.user?.email || null,
            amount: item.itemSubtotal,
            totalAmount: item.itemSubtotal,
            orderTotalAmount: item.itemSubtotal,
            chargeAmount: item.itemSubtotal,
            depositAmount: item.itemSubtotal,
            paidAmount: 0,
            remainingAmount: 0,
            accountingAmount: 0,
            quantity: item.quantity,
            shippingAddress: typeof shippingAddress === "string" ? shippingAddress.slice(0, 500) : null,
            status: "PENDING",
            checkoutGroupId: groupId,
            transferCode: idx === 0 ? transferCode : `${transferCode}_${idx}`,
            transactionId: `SPLIT-${transferCode}-${pledgeId.slice(0, 8)}`,
            paymentProvider: "VIETQR",
            isCashOnDelivery: false,
            stockReserved: item.reward.stock !== null,
            fulfillmentType: (item.reward.fulfillmentType as any) || "PHYSICAL",
            fulfillmentStatus: "AWAITING_PAYMENT",
            updatedAt: now,
          },
        });
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        parentOrderId: groupId,
        orderCode: parentOrderCode,
        totalAmount: grandTotal,
        currency: "VND",
        isSimulated: isSim,
        subOrders: subOrdersList,
        paymentDetails: {
          gateway: "VIETQR",
          paymentUrl: `/thanh-toan/chuyen-khoan?pledge=${groupId}`,
          qrCode: qrCodeUrl,
          accountNumber: escrow.accountNumber,
          accountName: escrow.accountHolder,
          bankName: escrow.bankName,
          transferContent,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        },
      },
    }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

