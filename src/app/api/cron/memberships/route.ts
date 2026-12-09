import { NextResponse } from "next/server";
import { unauthorizedCron } from "@/lib/cron-auth";
import { prisma } from "@/lib/prisma";
import { notificationService } from "@/services/db/notification.service";
import { MEMBERSHIP_GRACE_MS, MEMBERSHIP_INVOICE_MS, dueReminder, effectiveMembershipState } from "@/lib/membership-state";

export async function GET(request: Request) {
  const denied = await unauthorizedCron(request);
  if (denied) return denied;
  const now = new Date();
  const invoiceBefore = new Date(now.getTime() - MEMBERSHIP_INVOICE_MS);
  let expiredHolds = 0;
  let graced = 0;
  let ended = 0;
  let reminded = 0;
  let closedInvoices = 0;

  const pending = await prisma.memberships.findMany({
    where: { status: "PENDING_PAYMENT", holdUntil: { lte: now } },
    select: { id: true },
    take: 200,
  });
  for (const row of pending) {
    await prisma.memberships.update({ where: { id: row.id }, data: { status: "EXPIRED", updatedAt: now } });
    expiredHolds += 1;
  }

  const periods = await prisma.memberships.findMany({
    where: {
      OR: [
        { status: { in: ["ACTIVE", "PAST_DUE"] }, currentPeriodEnd: { lte: now } },
        { status: "GRACE", graceUntil: { lte: now } },
        { status: "GRACE", graceUntil: null, currentPeriodEnd: { lte: new Date(now.getTime() - MEMBERSHIP_GRACE_MS) } },
      ],
    },
    select: {
      id: true,
      supporterId: true,
      status: true,
      currentPeriodEnd: true,
      holdUntil: true,
      graceUntil: true,
      creator: { select: { name: true, displayName: true } },
    },
    take: 200,
  });
  for (const row of periods) {
    const state = effectiveMembershipState(row, now);
    if (state === "GRACE" && row.status !== "GRACE") {
      const graceUntil = row.graceUntil || (row.currentPeriodEnd ? new Date(row.currentPeriodEnd.getTime() + MEMBERSHIP_GRACE_MS) : new Date(now.getTime() + MEMBERSHIP_GRACE_MS));
      await prisma.memberships.update({ where: { id: row.id }, data: { status: "GRACE", graceUntil, updatedAt: now } });
      notificationService.send({
        userId: row.supporterId,
        type: "SYSTEM",
        title: "Membership ended — grace period",
        message: `The term ended and you keep access until ${graceUntil.toLocaleDateString("vi-VN")}. Renew to keep the spot after that date.`,
        payload: { href: "/dashboard/hoi-vien" },
      });
      graced += 1;
    } else if (state === "ENDED") {
      await prisma.memberships.update({
        where: { id: row.id },
        data: { status: "ENDED", updatedAt: now },
      });
      ended += 1;
    }
  }

  const staleInvoices = await prisma.pledges.findMany({
    where: { pledgeKind: "MEMBERSHIP", status: "PENDING", createdAt: { lt: invoiceBefore } },
    select: { id: true },
    take: 200,
  });
  for (const pledge of staleInvoices) {
    const closed = await prisma.pledges.updateMany({
      where: { id: pledge.id, status: "PENDING" },
      data: { status: "FAILED", cancellationReason: "Membership transfer order expired", updatedAt: now },
    });
    if (closed.count !== 1) continue;
    await prisma.memberships.updateMany({
      where: { pendingPledgeId: pledge.id, status: "PENDING_PAYMENT" },
      data: { status: "EXPIRED", pendingPledgeId: null, holdUntil: null, updatedAt: now },
    });
    await prisma.memberships.updateMany({
      where: { pendingPledgeId: pledge.id },
      data: { pendingTierId: null, pendingVersionId: null, pendingKind: null, pendingPledgeId: null, holdUntil: null, updatedAt: now },
    });
    closedInvoices += 1;
  }

  const remindRows = await prisma.memberships.findMany({
    where: {
      status: { in: ["ACTIVE", "PAST_DUE"] },
      canceledAt: null,
      currentPeriodEnd: { gt: now, lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) },
    },
    select: {
      id: true,
      supporterId: true,
      currentPeriodEnd: true,
      lastReminderAt: true,
      creator: { select: { name: true, displayName: true } },
    },
    take: 200,
  });
  for (const row of remindRows) {
    if (!row.currentPeriodEnd) continue;
    const slot = dueReminder(row.currentPeriodEnd, row.lastReminderAt, now);
    if (!slot) continue;
    const name = row.creator.displayName || row.creator.name;
    notificationService.send({
      userId: row.supporterId,
      type: "SYSTEM",
      title: "Renewal reminder",
      message: `The support period for ${name} ends on ${row.currentPeriodEnd.toLocaleDateString("vi-VN")}. Renew it yourself — the system does not charge you automatically.`,
      payload: { href: "/dashboard/hoi-vien" },
    });
    await prisma.memberships.update({ where: { id: row.id }, data: { lastReminderAt: now, updatedAt: now } });
    reminded += 1;
  }

  return NextResponse.json({ expiredHolds, graced, ended, reminded, closedInvoices });
}
