import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getErpStore } from "@/lib/odoo/erp-store";

function isPlatformAdmin(user: { role?: string; isAdmin?: boolean } | undefined) {
  return !!user && (user.role === "ADMIN" || !!user.isAdmin);
}

function isApprovedCreator(user: { role?: string; isAdmin?: boolean } | undefined) {
  return !!user && (user.role === "CREATOR" || user.role === "CREATOR_PRO");
}

export async function GET() {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
  const admin = isPlatformAdmin(user);
  if (!admin && !isApprovedCreator(user)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const store = getErpStore();
    const ownerWhere = admin || !user?.id ? {} : { campaigns: { creatorId: user.id } };

    const [rawOrders, rawProducts, customers, invoices, transactions] = await Promise.all([
      prisma.pledges.findMany({
        where: ownerWhere,
        take: 60,
        orderBy: { createdAt: "desc" },
        include: {
          users: {
            select: { id: true, name: true, email: true, phone: true, image: true },
          },
          campaigns: {
            select: { id: true, title: true, status: true },
          },
          rewards: {
            select: { id: true, title: true, minAmount: true, stock: true },
          },
        },
      }),
      prisma.rewards.findMany({
        where: ownerWhere,
        take: 60,
        orderBy: { createdAt: "desc" },
        include: {
          campaigns: {
            select: { id: true, title: true },
          },
        },
      }),
      admin
        ? prisma.users.findMany({
            take: 50,
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              role: true,
              image: true,
              createdAt: true,
              _count: {
                select: { pledges: true },
              },
            },
          })
        : Promise.resolve([]),
      admin
        ? prisma.backer_invoices.findMany({
            take: 40,
            orderBy: { issuedAt: "desc" },
          })
        : Promise.resolve([]),
      admin
        ? prisma.bank_transactions.findMany({
            take: 30,
            orderBy: { createdAt: "desc" },
          })
        : Promise.resolve([]),
    ]);

    // Format orders for frontend compatibility
    const orders = rawOrders.map((o) => ({
      ...o,
      paymentMethod: o.paymentProvider || (o.isCashOnDelivery ? "COD" : "ONLINE"),
      backerName: o.displayName,
      rewards: o.rewards
        ? {
            id: o.rewards.id,
            title: o.rewards.title,
            price: Number(o.rewards.minAmount || 0),
            stock: o.rewards.stock,
          }
        : null,
      chatter: store.chatter.filter((c) => c.orderId === o.id),
    }));

    // Format products for frontend compatibility
    const products = rawProducts.map((p, idx) => ({
      id: p.id,
      title: p.title,
      price: Number(p.minAmount || 0),
      stock: p.stock,
      sku: `SKU-${p.id.slice(-6).toUpperCase()}`,
      category: idx % 2 === 0 ? "Souvenir" : "Campaign product",
      shippingType: p.deliveryDate ? "Postal shipping" : "In-person pickup",
      location: "Central warehouse (Shelf A1)",
      lot: `LOT-${Date.now().toString().slice(-4)}`,
      campaigns: p.campaigns,
    }));

    // Calculate aggregated statistics
    const totalRevenue = orders
      .filter((o) => o.status === "SUCCESS")
      .reduce((sum, o) => sum + Number(o.amount || 0), 0);

    const totalPurchaseExpense = admin
      ? store.purchaseOrders.reduce((sum, po) => sum + po.totalAmount, 0)
      : 0;

    const paidOrdersCount = orders.filter((o) => o.status === "SUCCESS").length;
    const pendingOrdersCount = orders.filter((o) => o.status === "PENDING").length;
    const lowStockCount = products.filter((p) => p.stock !== null && p.stock < 10).length;

    return NextResponse.json({
      ok: true,
      data: {
        orders,
        products,
        customers,
        invoices,
        transactions,
        purchaseOrders: admin ? store.purchaseOrders : [],
        vendors: admin ? store.vendors : [],
        stockMoves: admin ? store.stockMoves : [],
        journalEntries: admin ? store.journalEntries : [],
        opportunities: admin ? store.opportunities : [],
        posSession: store.posSession,
        stats: {
          totalRevenue,
          totalPurchaseExpense,
          paidOrdersCount,
          pendingOrdersCount,
          totalProducts: products.length,
          totalCustomers: customers.length,
          lowStockCount,
          activeOpportunitiesCount: admin
            ? store.opportunities.filter((o) => o.stage !== "WON" && o.stage !== "LOST").length
            : 0,
        },
      },
    });
  } catch (err: any) {
    console.error("[Odoo API Error]", err);
    return NextResponse.json(
      { error: "Internal Server Error", message: err?.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await auth();
  const user = session?.user as { id?: string; name?: string; role?: string; isAdmin?: boolean } | undefined;
  const admin = isPlatformAdmin(user);
  if (!admin && !isApprovedCreator(user)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { action } = body;
    const creatorActions = new Set([
      "CREATE_POS_ORDER",
      "UPDATE_STOCK",
      "UPDATE_FULFILLMENT",
      "OPEN_POS_SESSION",
      "CLOSE_POS_SESSION",
    ]);
    if (!admin && !creatorActions.has(action)) {
      return NextResponse.json({ error: "This action is for admins only" }, { status: 403 });
    }
    const store = getErpStore();

    if (action === "CREATE_POS_ORDER") {
      const { items, paymentMethod, customerName, totalAmount } = body;
      if (!items || !items.length) {
        return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
      }

      const firstReward = items[0]?.rewardId
        ? await prisma.rewards.findUnique({
            where: { id: items[0].rewardId },
            select: { campaignId: true, id: true, stock: true, campaigns: { select: { creatorId: true } } },
          })
        : null;

      if (!admin) {
        if (!firstReward || firstReward.campaigns?.creatorId !== user?.id) {
          return NextResponse.json({ error: "This product is not in your shop" }, { status: 403 });
        }
      }

      let campaignId = firstReward?.campaignId;
      if (!campaignId && admin) {
        const fallbackCampaign = await prisma.campaigns.findFirst({ select: { id: true } });
        campaignId = fallbackCampaign?.id;
      }

      if (!campaignId) {
        return NextResponse.json({ error: "No campaigns in the system yet" }, { status: 400 });
      }

      const orderCode = `OD-POS-${Date.now().toString().slice(-6)}`;
      const pledge = await prisma.pledges.create({
        data: {
          id: `pledge_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          userId: user?.id || null,
          campaignId,
          rewardId: firstReward?.id || null,
          displayName: customerName || "Walk-in at the counter",
          amount: totalAmount || 0,
          chargeAmount: totalAmount || 0,
          totalAmount: totalAmount || 0,
          status: "SUCCESS",
          paymentProvider: paymentMethod === "cash" ? "CASH" : "VIETQR",
          fulfillmentStatus: "DELIVERED",
          transactionId: `TX-POS-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
          transferCode: orderCode,
          updatedAt: new Date(),
        },
      });

      // Update POS session cash & QR counters
      if (paymentMethod === "cash") {
        store.posSession.totalCashSales += totalAmount;
      } else {
        store.posSession.totalQrSales += totalAmount;
      }

      // Add Stock Move record
      store.stockMoves.unshift({
        id: `sm-${Date.now()}`,
        ref: `OUT/${orderCode}`,
        type: "OUT",
        productName: items.map((i: any) => i.name).join(", "),
        qty: items.reduce((s: number, i: any) => s + (i.qty || 1), 0),
        sourceLocation: "Central warehouse",
        destLocation: `POS walk-in (${customerName || "Counter customer"})`,
        date: new Date().toISOString(),
        status: "DONE",
      });

      // Add Journal Entry
      store.journalEntries.unshift({
        id: `je-${Date.now()}`,
        entryNumber: `POS/${new Date().getFullYear()}/${Date.now().toString().slice(-4)}`,
        date: new Date().toISOString(),
        ref: `POS counter sale - Order ${orderCode}`,
        lines: [
          {
            accountCode: paymentMethod === "cash" ? "111" : "112",
            accountName: paymentMethod === "cash" ? "Cash in the POS drawer" : "Bank balance at Vietcombank",
            debit: totalAmount,
            credit: 0,
            label: `Payment received for order ${orderCode}`,
          },
          {
            accountCode: "511",
            accountName: "Revenue from sales of goods and services",
            debit: 0,
            credit: Math.round(totalAmount / 1.08),
            label: "Souvenir and product sales revenue",
          },
          {
            accountCode: "3331",
            accountName: "Output VAT payable (8%)",
            debit: 0,
            credit: totalAmount - Math.round(totalAmount / 1.08),
            label: "VAT 8%",
          },
        ],
        totalDebit: totalAmount,
        totalCredit: totalAmount,
      });

      // Decrease stock if reward selected
      if (firstReward?.id && firstReward.stock !== null) {
        const qtyBought = items[0]?.qty || 1;
        await prisma.rewards.update({
          where: { id: firstReward.id },
          data: { stock: Math.max(0, firstReward.stock - qtyBought) },
        });
      }

      return NextResponse.json({ ok: true, order: pledge });
    }

    if (action === "CREATE_PURCHASE_ORDER") {
      const { vendorName, vendorPhone, lines, notes } = body;
      const poNumber = `PO-${new Date().getFullYear()}-${String(store.purchaseOrders.length + 1).padStart(3, "0")}`;
      const totalAmount = (lines || []).reduce((s: number, l: any) => s + (l.qty * l.unitCost), 0);

      const newPo = {
        id: `po-${Date.now()}`,
        poNumber,
        vendorName: vendorName || "Partner supplier",
        vendorPhone,
        orderDate: new Date().toISOString(),
        lines: lines || [],
        totalAmount,
        status: "CONFIRMED" as const,
        notes,
      };

      store.purchaseOrders.unshift(newPo);
      return NextResponse.json({ ok: true, po: newPo });
    }

    if (action === "RECEIVE_PURCHASE_ORDER") {
      const { poId } = body;
      const po = store.purchaseOrders.find((p) => p.id === poId);
      if (!po) return NextResponse.json({ error: "Purchase not found" }, { status: 404 });

      po.status = "RECEIVED";

      // Increment stocks if lines have rewardId
      for (const line of po.lines) {
        if (line.rewardId) {
          await prisma.rewards.update({
            where: { id: line.rewardId },
            data: { stock: { increment: line.qty } },
          });
        }

        // Add stock move IN
        store.stockMoves.unshift({
          id: `sm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          ref: `IN/${po.poNumber}`,
          type: "IN",
          productName: line.name,
          qty: line.qty,
          sourceLocation: po.vendorName,
          destLocation: "Central warehouse",
          date: new Date().toISOString(),
          status: "DONE",
        });
      }

      // Add accounting journal entry for purchase
      store.journalEntries.unshift({
        id: `je-po-${Date.now()}`,
        entryNumber: `BILL/${new Date().getFullYear()}/${Date.now().toString().slice(-4)}`,
        date: new Date().toISOString(),
        ref: `Goods receipt for purchase order ${po.poNumber} (${po.vendorName})`,
        lines: [
          {
            accountCode: "156",
            accountName: "Inventory goods",
            debit: po.totalAmount,
            credit: 0,
            label: `Stock in for order ${po.poNumber}`,
          },
          {
            accountCode: "331",
            accountName: "Payable to sellers (vendors)",
            debit: 0,
            credit: po.totalAmount,
            label: `Amount payable to ${po.vendorName}`,
          },
        ],
        totalDebit: po.totalAmount,
        totalCredit: po.totalAmount,
      });

      return NextResponse.json({ ok: true, po });
    }

    if (action === "ADD_CHATTER_NOTE") {
      const { orderId, content, type } = body;
      const newNote = {
        id: `note-${Date.now()}`,
        orderId,
        authorName: user?.name || "Admin",
        content,
        createdAt: new Date().toISOString(),
        type: type || "NOTE",
      };
      store.chatter.push(newNote);
      return NextResponse.json({ ok: true, note: newNote });
    }

    if (action === "UPDATE_CRM_STAGE") {
      const { oppId, stage } = body;
      const opp = store.opportunities.find((o) => o.id === oppId);
      if (opp) {
        opp.stage = stage;
      }
      return NextResponse.json({ ok: true, opp });
    }

    if (action === "CLOSE_POS_SESSION") {
      const { countedCash } = body;
      store.posSession.status = "CLOSED";
      store.posSession.closingCash = countedCash ?? (store.posSession.openingCash + store.posSession.totalCashSales);
      store.posSession.closedAt = new Date().toISOString();
      return NextResponse.json({ ok: true, session: store.posSession });
    }

    if (action === "OPEN_POS_SESSION") {
      const { openingCash } = body;
      store.posSession = {
        id: `POS-SESS-${Date.now().toString().slice(-4)}`,
        cashierName: user?.name || "Admin",
        openingCash: openingCash || 2000000,
        closingCash: null,
        totalCashSales: 0,
        totalQrSales: 0,
        openedAt: new Date().toISOString(),
        closedAt: null,
        status: "OPEN",
      };
      return NextResponse.json({ ok: true, session: store.posSession });
    }

    if (action === "UPDATE_FULFILLMENT") {
      const { pledgeId, status } = body;
      const validStatuses = ["UNFULFILLED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
      if (!validStatuses.includes(status)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }

      if (!admin) {
        const owned = await prisma.pledges.findFirst({
          where: { id: pledgeId, campaigns: { creatorId: user?.id } },
          select: { id: true },
        });
        if (!owned) {
          return NextResponse.json({ error: "This order does not belong to your shop" }, { status: 403 });
        }
      }

      const updated = await prisma.pledges.update({
        where: { id: pledgeId },
        data: { fulfillmentStatus: status as any, updatedAt: new Date() },
      });

      return NextResponse.json({ ok: true, pledge: updated });
    }

    if (action === "UPDATE_STOCK") {
      const { rewardId, newStock } = body;
      if (typeof newStock !== "number") {
        return NextResponse.json({ error: "Invalid quantity" }, { status: 400 });
      }

      if (!admin) {
        const owned = await prisma.rewards.findFirst({
          where: { id: rewardId, campaigns: { creatorId: user?.id } },
          select: { id: true },
        });
        if (!owned) {
          return NextResponse.json({ error: "This product is not in your shop" }, { status: 403 });
        }
      }

      const updated = await prisma.rewards.update({
        where: { id: rewardId },
        data: { stock: Math.max(0, newStock) },
      });

      return NextResponse.json({ ok: true, reward: updated });
    }

    return NextResponse.json({ error: "Action not supported" }, { status: 400 });
  } catch (err: any) {
    console.error("[Odoo Action Error]", err);
    return NextResponse.json(
      { error: "Action failed", message: err?.message },
      { status: 500 }
    );
  }
}
