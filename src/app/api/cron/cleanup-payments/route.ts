import { NextResponse } from "next/server";
import { unauthorizedCron } from "@/lib/cron-auth";
import { prisma } from "@/lib/prisma";
import { retryStuckDigital } from "@/lib/payment/retry-digital";

const GROUP_TRANSACTION_MS = 15_000;

class GroupCancelConflict extends Error {
  constructor() {
    super("group-cancel-conflict");
    this.name = "GroupCancelConflict";
  }
}

/**
 * CRON: clear PENDING bank-transfer sessions older than 48 hours.
 * The window stays at 48 hours because bank reconciliation is manual, not a 15-minute card checkout.
 * Do not touch COD and do not touch SUCCESS.
 * Lock a row only while its status is still PENDING, so inventory for an order just reconciled is not released.
 * A checkout group is canceled as a whole, or not at all.
 */
export async function GET(request: Request) {
  const denied = await unauthorizedCron(request);
  if (denied) return denied;

  try {
    const threshold = new Date(Date.now() - 48 * 60 * 60 * 1000);

    const stalePledges = await prisma.pledges.findMany({
      where: {
        status: "PENDING",
        createdAt: { lt: threshold },
        paymentProvider: { not: "COD" },
        NOT: { pledgeKind: "MEMBERSHIP" },
      },
      select: {
        id: true,
        rewardId: true,
        quantity: true,
        stockReserved: true,
        checkoutGroupId: true,
      },
      orderBy: { createdAt: "asc" },
      take: 200,
    });

    let closed = 0;
    const seenGroups = new Set<string>();
    for (const pledge of stalePledges) {
      if (pledge.checkoutGroupId) {
        if (seenGroups.has(pledge.checkoutGroupId)) continue;
        seenGroups.add(pledge.checkoutGroupId);
        const groupId = pledge.checkoutGroupId;
        try {
          const didClose = await prisma.$transaction(async (tx) => {
            const group = await tx.pledges.findMany({
              where: { checkoutGroupId: groupId },
              select: { id: true, rewardId: true, quantity: true, stockReserved: true, status: true, paymentProvider: true },
            });
            if (group.some((line) => line.status === "SUCCESS")) return 0;
            const pending = group
              .filter((line) => line.status === "PENDING" && line.paymentProvider !== "COD")
              .sort((a, b) => a.id.localeCompare(b.id));
            for (const line of pending) {
              const updated = await tx.pledges.updateMany({
                where: { id: line.id, status: "PENDING" },
                data: {
                  status: "FAILED",
                  stockReserved: false,
                  fulfillmentStatus: line.rewardId ? "CANCELED" : "NOT_APPLICABLE",
                  cancellationReason: "Transfer session expired (not yet reconciled)",
                  updatedAt: new Date(),
                },
              });
              if (updated.count !== 1) throw new GroupCancelConflict();
            }
            const restock = pending
              .filter((line) => line.stockReserved && line.rewardId)
              .sort((a, b) => String(a.rewardId).localeCompare(String(b.rewardId)));
            for (const line of restock) {
              await tx.rewards.update({
                where: { id: line.rewardId! },
                data: { stock: { increment: line.quantity }, updatedAt: new Date() },
              });
            }
            return pending.length;
          }, { maxWait: GROUP_TRANSACTION_MS, timeout: GROUP_TRANSACTION_MS });
          closed += didClose;
        } catch (error) {
          if (error instanceof GroupCancelConflict) {
            console.error(`cart ${groupId} was just processed by the webhook, skipping`);
            continue;
          }
          console.error("[CLEANUP] cart error", groupId, error instanceof Error ? error.message : "unknown");
        }
        continue;
      }
      const didClose = await prisma.$transaction(async (tx) => {
        const updated = await tx.pledges.updateMany({
          where: { id: pledge.id, status: "PENDING" },
          data: {
            status: "FAILED",
            stockReserved: false,
            fulfillmentStatus: pledge.rewardId ? "CANCELED" : "NOT_APPLICABLE",
            cancellationReason: "Transfer session expired (not yet reconciled)",
            updatedAt: new Date(),
          },
        });
        if (updated.count !== 1) return false;
        if (pledge.stockReserved && pledge.rewardId) {
          await tx.rewards.update({
            where: { id: pledge.rewardId },
            data: { stock: { increment: pledge.quantity }, updatedAt: new Date() },
          });
        }
        return true;
      });
      if (didClose) closed += 1;
    }

    try {
      await retryStuckDigital({ take: 30 });
    } catch (error) {
      console.error("[CLEANUP] digital redelivery failed", error instanceof Error ? error.message : "unknown");
    }

    return NextResponse.json({
      success: true,
      closed,
      message: `Marked ${closed} expired transactions as failed.`,
    });
  } catch (error: any) {
    console.error("Cron Error (cleanup):", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
