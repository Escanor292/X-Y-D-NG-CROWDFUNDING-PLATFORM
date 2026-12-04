import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Decimal } from "@prisma/client/runtime/library";
import { isBillingInterval, MAX_ACTIVE_TIERS } from "@/lib/membership-interval";
import { normalizeSeatLimit, saveSeatLimit, saveTierBenefits } from "@/lib/membership-benefits";
import { publishTierVersion } from "@/lib/membership-versions";
import { MIN_DONATION_AMOUNT } from "@/lib/payment/pledge-charge";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const { id } = await context.params;
  const tier = await prisma.support_tiers.findUnique({ where: { id }, select: { creatorId: true } });
  if (!tier || tier.creatorId !== userId) return NextResponse.json({ error: "Support tier not found" }, { status: 404 });

  const body = await request.json().catch(() => null);
  const data: {
    title?: string;
    description?: string | null;
    amount?: Decimal;
    interval?: "WEEK" | "MONTH" | "QUARTER" | "YEAR";
    isActive?: boolean;
    allowRenewWhenPaused?: boolean;
    customPerks?: string | null;
    updatedAt: Date;
  } = { updatedAt: new Date() };
  if (typeof body?.title === "string") {
    const title = body.title.trim().slice(0, 80);
    if (!title) return NextResponse.json({ error: "Invalid name" }, { status: 400 });
    data.title = title;
  }
  if (typeof body?.description === "string") data.description = body.description.trim().slice(0, 400) || null;
  if (body?.amount !== undefined) {
    const amount = Number(body.amount);
    if (!Number.isInteger(amount) || amount < MIN_DONATION_AMOUNT || amount > 100_000_000) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }
    data.amount = new Decimal(amount);
  }
  if (body?.interval !== undefined) {
    if (!isBillingInterval(body.interval)) {
      return NextResponse.json({ error: "Invalid period" }, { status: 400 });
    }
    data.interval = body.interval;
  }
  if (typeof body?.isActive === "boolean") {
    if (body.isActive === true) {
      const open = await prisma.support_tiers.count({ where: { creatorId: userId, isActive: true, id: { not: id } } });
      if (open >= MAX_ACTIVE_TIERS) {
        return NextResponse.json({ error: `At most ${MAX_ACTIVE_TIERS} tiers can be open` }, { status: 400 });
      }
    }
    data.isActive = body.isActive;
  }
  if (typeof body?.allowRenewWhenPaused === "boolean") data.allowRenewWhenPaused = body.allowRenewWhenPaused;
  if (typeof body?.customPerks === "string") data.customPerks = body.customPerks.trim().slice(0, 400) || null;
  const versioned = body?.amount !== undefined || body?.interval !== undefined || body?.benefits !== undefined || body?.seatLimit !== undefined || body?.allowRenewWhenPaused !== undefined || body?.customPerks !== undefined;
  await prisma.support_tiers.update({ where: { id }, data });
  if (body?.benefits !== undefined) await saveTierBenefits(id, body.benefits);
  if (body?.seatLimit !== undefined) await saveSeatLimit(id, normalizeSeatLimit(body.seatLimit));
  if (versioned) await publishTierVersion(id, { applyToCurrent: body?.applyToCurrent === true });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const { id } = await context.params;
  const tier = await prisma.support_tiers.findUnique({ where: { id }, select: { creatorId: true } });
  if (!tier || tier.creatorId !== userId) return NextResponse.json({ error: "Support tier not found" }, { status: 404 });
  const occupied = await prisma.memberships.count({ where: { OR: [{ tierId: id }, { pendingTierId: id }] } });
  if (occupied) return NextResponse.json({ error: "This plan has had members. You can only stop selling it, not delete it." }, { status: 409 });
  await prisma.tier_versions.deleteMany({ where: { tierId: id } });
  await prisma.support_tiers.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
