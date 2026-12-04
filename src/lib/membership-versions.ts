import { prisma } from "@/lib/prisma";
import { Decimal } from "@prisma/client/runtime/library";
import { normalizeInterval } from "@/lib/membership-interval";
import { loadSeatLimits, loadTierBenefits, normalizeBenefits } from "@/lib/membership-benefits";
import { canApplyVersionToCurrent, resolveSnapshotBenefits } from "@/lib/membership-state";
import { notificationService } from "@/services/db/notification.service";

export async function latestTierVersion(tierId: string) {
  return prisma.tier_versions.findFirst({
    where: { tierId },
    orderBy: { createdAt: "desc" },
  });
}

export async function publishTierVersion(tierId: string, options?: { applyToCurrent?: boolean }) {
  const tier = await prisma.support_tiers.findUnique({ where: { id: tierId } });
  if (!tier) return null;
  const openTiers = await prisma.support_tiers.findMany({
    where: { creatorId: tier.creatorId, isActive: true },
    select: { id: true, amount: true },
  });
  const ids = [...new Set([tier.id, ...openTiers.map((item) => item.id)])];
  const [benefits, seats] = await Promise.all([loadTierBenefits(ids), loadSeatLimits([tier.id])]);
  const mineBenefits = benefits.get(tier.id) || [];
  const mine = { tierId: tier.id, amount: Number(tier.amount), benefits: mineBenefits };
  const snapshots = openTiers.map((item) => ({
    tierId: item.id,
    amount: Number(item.amount),
    benefits: benefits.get(item.id) || [],
  }));
  const previous = await latestTierVersion(tier.id);
  const resolved = resolveSnapshotBenefits(snapshots, mine);
  const created = await prisma.tier_versions.create({
    data: {
      id: crypto.randomUUID(),
      tierId: tier.id,
      amount: new Decimal(Number(tier.amount)),
      interval: normalizeInterval(tier.interval),
      benefits: JSON.stringify(mineBenefits),
      resolvedBenefits: JSON.stringify(resolved),
      seatLimit: seats.get(tier.id) ?? null,
      allowRenewWhenPaused: tier.allowRenewWhenPaused,
      customPerks: tier.customPerks,
    },
  });
  const before = previous
    ? { amount: Number(previous.amount), interval: previous.interval, benefits: normalizeBenefits(previous.benefits) }
    : null;
  const after = { amount: Number(tier.amount), interval: normalizeInterval(tier.interval), benefits: mineBenefits };
  const apply = Boolean(options?.applyToCurrent && before && canApplyVersionToCurrent(before, after));
  const now = new Date();
  if (!previous) {
    await prisma.memberships.updateMany({
      where: { tierId: tier.id, tierVersionId: null, status: { in: ["ACTIVE", "PAST_DUE", "GRACE", "PENDING_PAYMENT"] } },
      data: { tierVersionId: created.id, updatedAt: now },
    });
    return created;
  }
  if (apply) {
    await prisma.memberships.updateMany({
      where: {
        tierId: tier.id,
        tierVersionId: previous.id,
        status: { in: ["ACTIVE", "PAST_DUE"] },
        currentPeriodEnd: { gt: now },
      },
      data: { tierVersionId: created.id, updatedAt: now },
    });
  }
  if (!before) return created;
  const removed = before.benefits.filter((benefit) => !after.benefits.includes(benefit));
  const priceUp = after.amount > before.amount;
  const intervalChanged = before.interval !== after.interval;
  if (!apply && removed.length === 0 && !priceUp && !intervalChanged) return created;
  const members = await prisma.memberships.findMany({
    where: {
      tierId: tier.id,
      status: { in: ["ACTIVE", "PAST_DUE", "GRACE"] },
      OR: [{ currentPeriodEnd: { gt: now } }, { graceUntil: { gt: now } }],
    },
    select: { supporterId: true },
  });
  const message = apply
    ? `The ${tier.title} plan applies new benefits to the period you are paying for.`
    : priceUp
      ? `The ${tier.title} plan costs more starting next period. This period keeps the price from when you activated.`
      : removed.length
        ? `The ${tier.title} plan drops some benefits next period. This period keeps the benefits from when you activated.`
        : `The ${tier.title} plan changes its billing period at the next renewal. This period stays the same.`;
  for (const member of members) {
    notificationService.send({
      userId: member.supporterId,
      type: "SYSTEM",
      title: apply ? "Membership plan just added a benefit" : "Membership plan has a new version",
      message,
      payload: { href: "/dashboard/hoi-vien" },
    });
  }
  return created;
}

export async function backfillMissingSnapshots(creatorId: string) {
  const missing = await prisma.memberships.findMany({
    where: { creatorId, tierVersionId: null, status: { in: ["ACTIVE", "GRACE", "PAST_DUE", "PENDING_PAYMENT"] } },
    select: { tierId: true },
    distinct: ["tierId"],
  });
  for (const row of missing) {
    let oldest = await prisma.tier_versions.findFirst({
      where: { tierId: row.tierId },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });
    if (!oldest) {
      const created = await publishTierVersion(row.tierId);
      oldest = created ? { id: created.id } : null;
    }
    if (!oldest) continue;
    await prisma.memberships.updateMany({
      where: { creatorId, tierId: row.tierId, tierVersionId: null, status: { in: ["ACTIVE", "GRACE", "PAST_DUE", "PENDING_PAYMENT"] } },
      data: { tierVersionId: oldest.id, updatedAt: new Date() },
    });
  }
}
