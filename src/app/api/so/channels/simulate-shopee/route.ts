import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isAdmin = user.role === "ADMIN" || user.isAdmin === true;
  const isCreator = user.role === "CREATOR" || user.role === "CREATOR_PRO";
  if (!isAdmin && !isCreator) {
    return NextResponse.json({ error: "Only Creator, Creator Pro, or admin can simulate multi-channel orders." }, { status: 403 });
  }

  const body = await req.json();
  const { orderSn = `SP-SIM-${Date.now().toString().slice(-6)}`, quantity = 1, itemSku } = body;
  const qty = Math.max(1, Number(quantity) || 1);

  try {
    const ownerScope = isAdmin ? {} : { campaigns: { creatorId: user.id } };
    const reward = itemSku
      ? await prisma.rewards.findFirst({
          where: { id: String(itemSku), isActive: true, ...ownerScope },
        })
      : await prisma.rewards.findFirst({
          where: { isActive: true, stock: { gt: 0 }, ...ownerScope },
          orderBy: { updatedAt: "desc" },
        });

    if (!reward) {
      return NextResponse.json({
        success: false,
        message: "No product in your shop to deduct from stock. Add a reward to the campaign first.",
      }, { status: 404 });
    }

    if (reward.stock != null) {
      const remaining = Math.max(0, reward.stock - qty);
      await prisma.rewards.update({
        where: { id: reward.id },
        data: { stock: remaining },
      });

      return NextResponse.json({
        success: true,
        message: `Simulated order #${orderSn} received. Removed ${qty} «${reward.title}» from your stock, ${remaining} left.`,
        data: {
          orderSn,
          itemTitle: reward.title,
          quantity: qty,
          remainingStock: remaining,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: `Recorded simulated order #${orderSn} for «${reward.title}». Stock is unlimited, so nothing was deducted.`,
      data: { orderSn, itemTitle: reward.title, quantity: qty },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

