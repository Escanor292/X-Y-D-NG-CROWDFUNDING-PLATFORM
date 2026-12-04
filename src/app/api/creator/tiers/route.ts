import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Decimal } from "@prisma/client/runtime/library";
import { canPublishTiers, heldSeatsByTier, MAX_ACTIVE_TIERS } from "@/lib/membership";
import { isBillingInterval, normalizeInterval } from "@/lib/membership-interval";
import { loadSeatLimits, loadTierBenefits, normalizeSeatLimit, saveSeatLimit, saveTierBenefits } from "@/lib/membership-benefits";
import { publishTierVersion } from "@/lib/membership-versions";
import { MIN_DONATION_AMOUNT } from "@/lib/payment/pledge-charge";

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const tiers = await prisma.support_tiers.findMany({
    where: { creatorId: userId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  const benefits = await loadTierBenefits(tiers.map((tier) => tier.id));
  const seats = await loadSeatLimits(tiers.map((tier) => tier.id));
  const held = await heldSeatsByTier(userId, tiers.map((tier) => tier.id));
  return NextResponse.json({
    tiers: tiers.map((tier) => ({
      id: tier.id,
      title: tier.title,
      description: tier.description,
      amount: Number(tier.amount),
      interval: normalizeInterval(tier.interval),
      isActive: tier.isActive,
      sortOrder: tier.sortOrder,
      benefits: benefits.get(tier.id) || [],
      seatLimit: seats.get(tier.id) ?? null,
      seatsTaken: held.get(tier.id) || 0,
      allowRenewWhenPaused: tier.allowRenewWhenPaused,
      customPerks: tier.customPerks,
    })),
  });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
  if (!user?.id) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  if (!canPublishTiers(user)) {
    return NextResponse.json({ error: "Only Creators who have been approved can open long-term support tiers" }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim().slice(0, 80) : "";
  const description = typeof body?.description === "string" ? body.description.trim().slice(0, 400) : "";
  const amount = Number(body?.amount);
  if (!isBillingInterval(body?.interval)) {
    return NextResponse.json({ error: "Choose a period: week, month, quarter, or year." }, { status: 400 });
  }
  if (!title || !Number.isInteger(amount) || amount < MIN_DONATION_AMOUNT || amount > 100_000_000) {
    return NextResponse.json({ error: "The name or amount is not valid. Minimum 50,000₫." }, { status: 400 });
  }
  const activeCount = await prisma.support_tiers.count({ where: { creatorId: user.id, isActive: true } });
  if (activeCount >= MAX_ACTIVE_TIERS) {
    return NextResponse.json({ error: `You can have at most ${MAX_ACTIVE_TIERS} open tiers` }, { status: 400 });
  }
  const now = new Date();
  const tier = await prisma.support_tiers.create({
    data: {
      id: crypto.randomUUID(),
      creatorId: user.id,
      title,
      description: description || null,
      amount: new Decimal(amount),
      interval: body.interval,
      allowRenewWhenPaused: body?.allowRenewWhenPaused === true,
      customPerks: typeof body?.customPerks === "string" ? body.customPerks.trim().slice(0, 400) || null : null,
      sortOrder: activeCount,
      updatedAt: now,
    },
  });
  const benefits = await saveTierBenefits(tier.id, body?.benefits);
  if (body?.seatLimit !== undefined) await saveSeatLimit(tier.id, normalizeSeatLimit(body.seatLimit));
  await publishTierVersion(tier.id);
  return NextResponse.json({ id: tier.id, benefits, seatLimit: normalizeSeatLimit(body?.seatLimit) }, { status: 201 });
}
