import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isSimulationMode } from "@/lib/platform-settings";
import { readIntegrationSettings } from "@/lib/integration-settings";
import { auth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    // SEC-04: Require Shopee webhook auth via a secret token or admin permission
    const settings = await readIntegrationSettings();
    const secret = settings.shopeeWebhookSecret || process.env.SHOPEE_WEBHOOK_SECRET;
    const authHeader = req.headers.get("authorization");
    const webhookSecretHeader = req.headers.get("x-shopee-secret") || req.headers.get("x-webhook-secret");

    let isAuthorized = false;

    const providedToken = webhookSecretHeader || (authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : authHeader?.trim());

    if (secret && providedToken && providedToken === secret) {
      isAuthorized = true;
    }

    if (!isAuthorized) {
      const session = await auth();
      const user = session?.user as { role?: string; isAdmin?: boolean } | undefined;
      if (user && (user.role === "ADMIN" || user.isAdmin === true)) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return NextResponse.json(
        { error: "Unauthorized: Shopee webhook verification code or Admin permission required" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { order_sn, items = [], shop_id, buyer_username } = body;

    const isSim = await isSimulationMode();
    const orderSn = order_sn || `SHOPEE-${Date.now()}`;

    // Reduce local product stock when the SKU / rewardId matches
    let updatedCount = 0;
    for (const item of items) {
      if (item.reward_id) {
        await prisma.rewards.updateMany({
          where: { id: item.reward_id, stock: { gte: item.quantity || 1 } },
          data: { stock: { decrement: item.quantity || 1 }, updatedAt: new Date() },
        });
        updatedCount++;
      }
    }

    return NextResponse.json({
      success: true,
      orderSn,
      isSimulated: isSim,
      message: `Synced the Shopee order (${orderSn}) into the ERP and reduced stock.`,
      syncedItems: updatedCount,
    });
  } catch (err: any) {
    console.error("[SHOPEE WEBHOOK]", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

