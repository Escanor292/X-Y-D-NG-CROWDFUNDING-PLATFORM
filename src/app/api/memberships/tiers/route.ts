import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeInterval } from "@/lib/membership-interval";
import { loadSeatLimits, loadTierBenefits } from "@/lib/membership-benefits";
import { heldSeatsByTier } from "@/lib/membership";

export async function GET(request: NextRequest) {
  const creatorId = request.nextUrl.searchParams.get("creatorId")?.trim() || "";
  if (!creatorId) return NextResponse.json({ error: "Missing creator" }, { status: 400 });
  const tiers = await prisma.support_tiers.findMany({
    where: { creatorId, isActive: true },
    orderBy: [{ amount: "asc" }],
    select: { id: true, title: true, description: true, amount: true, interval: true, customPerks: true },
  });
  if (!tiers.length) return NextResponse.json({ tiers: [] });
  const benefits = await loadTierBenefits(tiers.map((tier) => tier.id));
  const seats = await loadSeatLimits(tiers.map((tier) => tier.id));
  const takenByTier = await heldSeatsByTier(creatorId, tiers.map((tier) => tier.id));
  return NextResponse.json({
    tiers: tiers.map((tier) => ({
      id: tier.id,
      title: tier.title,
      description: tier.description,
      amount: Number(tier.amount),
      interval: normalizeInterval(tier.interval),
      benefits: benefits.get(tier.id) || [],
      seatLimit: seats.get(tier.id) ?? null,
      seatsTaken: takenByTier.get(tier.id) || 0,
      customPerks: tier.customPerks,
    })),
  });
}
