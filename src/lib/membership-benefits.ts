import { prisma } from "@/lib/prisma";
import { MIN_DONATION_AMOUNT } from "@/lib/payment/pledge-charge";
import { hasMembershipRights } from "@/lib/membership-state";
import { toDialect } from "@/lib/sql/dialect";
import {
  BENEFIT_CATALOG,
  MEMBER_DISCOUNT_PERCENT,
  checkoutFloor,
  isContentGate,
  type BenefitId,
  type ContentGate,
} from "@/lib/membership-benefit-catalog";

export {
  BENEFIT_CATALOG,
  benefitLabel,
  MEMBER_DISCOUNT_PERCENT,
  splitMemberVisibility,
  applyMemberDiscount,
  normalizeSeatLimit,
  checkoutFloor,
  payableAfterMemberDiscount,
  requiredContentBenefit,
  inheritedBenefits,
} from "@/lib/membership-benefit-catalog";
export type { BenefitId, ContentGate } from "@/lib/membership-benefit-catalog";

const IDS = new Set<string>(BENEFIT_CATALOG.map((item) => item.id));

function exec(sql: string, ...params: unknown[]) {
  return prisma.$executeRawUnsafe(toDialect(sql, "sqlserver"), ...params);
}

function query<T>(sql: string, ...params: unknown[]) {
  return prisma.$queryRawUnsafe<T>(toDialect(sql, "sqlserver"), ...params);
}

export function normalizeBenefits(value: unknown): BenefitId[] {
  const raw = Array.isArray(value) ? value : typeof value === "string" ? safeParse(value) : [];
  const seen = new Set<string>();
  const out: BenefitId[] = [];
  for (const item of raw) {
    const id = typeof item === "string" ? item : typeof item === "object" && item && "id" in item ? String((item as { id: unknown }).id) : "";
    if (!IDS.has(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id as BenefitId);
  }
  return out;
}

function safeParse(value: string) {
  try {
    return JSON.parse(value);
  } catch {
    return [];
  }
}

let ensured = false;

export async function ensureBenefitColumn() {
  if (ensured) return;
  const statements = [
    `ALTER TABLE support_tiers ADD COLUMN IF NOT EXISTS benefits JSONB`,
    `ALTER TABLE support_tiers ADD COLUMN IF NOT EXISTS "seatLimit" INTEGER`,
    `ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS "memberGate" TEXT`,
    `ALTER TABLE rewards ADD COLUMN IF NOT EXISTS "memberGate" TEXT`,
    `CREATE TABLE IF NOT EXISTS creator_polls (
      id TEXT PRIMARY KEY,
      "creatorId" TEXT NOT NULL,
      question TEXT NOT NULL,
      options JSONB NOT NULL,
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      "closedAt" TIMESTAMPTZ
    )`,
    `CREATE TABLE IF NOT EXISTS creator_poll_votes (
      "pollId" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "optionIndex" INTEGER NOT NULL,
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY ("pollId", "userId")
    )`,
  ];
  try {
    for (const statement of statements) {
      try {
        await exec(statement);
      } catch {
        // The column or enum already exists, or this is SQL Server. Continue with the remaining statements.
      }
    }
    ensured = true;
  } catch {
    ensured = false;
  }
}

export async function loadTierBenefits(tierIds: string[]) {
  const map = new Map<string, BenefitId[]>();
  if (!tierIds.length) return map;
  await ensureBenefitColumn();
  for (const id of tierIds) {
    try {
      const rows = await query<Array<{ benefits: unknown }>>(
        `SELECT benefits FROM support_tiers WHERE id = $1`,
        id,
      );
      map.set(id, normalizeBenefits(rows[0]?.benefits));
    } catch {
      map.set(id, []);
    }
  }
  return map;
}

export async function saveTierBenefits(tierId: string, benefits: unknown) {
  await ensureBenefitColumn();
  const clean = normalizeBenefits(benefits);
  await exec(
    `UPDATE support_tiers SET benefits = $1::jsonb WHERE id = $2`,
    JSON.stringify(clean),
    tierId,
  );
  return clean;
}

export async function loadSeatLimits(tierIds: string[]) {
  const map = new Map<string, number | null>();
  if (!tierIds.length) return map;
  await ensureBenefitColumn();
  for (const id of tierIds) {
    try {
      const rows = await query<Array<{ seatLimit: number | null }>>(
        `SELECT "seatLimit" FROM support_tiers WHERE id = $1`,
        id,
      );
      map.set(id, rows[0]?.seatLimit ?? null);
    } catch {
      map.set(id, null);
    }
  }
  return map;
}

export async function saveSeatLimit(tierId: string, seatLimit: number | null) {
  await ensureBenefitColumn();
  await exec(
    `UPDATE support_tiers SET "seatLimit" = $1 WHERE id = $2`,
    seatLimit,
    tierId,
  );
}

export async function tierHasOpenSeat(tierId: string, supporterId: string) {
  await ensureBenefitColumn();
  let limit: number | null = null;
  try {
    const rows = await query<Array<{ seatLimit: number | null }>>(
      `SELECT "seatLimit" FROM support_tiers WHERE id = $1`,
      tierId,
    );
    limit = rows[0]?.seatLimit ?? null;
  } catch {
    return true;
  }
  if (!limit || limit < 1) return true;
  const existing = await prisma.memberships.findFirst({
    where: { tierId, supporterId, status: "ACTIVE" },
    select: { id: true },
  });
  if (existing) return true;
  const taken = await prisma.memberships.count({ where: { tierId, status: "ACTIVE" } });
  return taken < limit;
}

export async function loadMemberGate(table: "blog_posts" | "rewards", id: string) {
  await ensureBenefitColumn();
  try {
    const rows = await query<Array<{ memberGate: string | null }>>(
      `SELECT "memberGate" FROM ${table} WHERE id = $1`,
      id,
    );
    return isContentGate(rows[0]?.memberGate) ? rows[0].memberGate : null;
  } catch {
    return null;
  }
}

export async function loadMemberGates(table: "blog_posts" | "rewards", ids: string[]) {
  const map = new Map<string, ContentGate | null>();
  if (!ids.length) return map;
  await ensureBenefitColumn();
  for (const id of ids) map.set(id, await loadMemberGate(table, id));
  return map;
}

export async function saveMemberGate(table: "blog_posts" | "rewards", id: string, gate: string | null) {
  await ensureBenefitColumn();
  const clean = isContentGate(gate) ? gate : null;
  await exec(
    `UPDATE ${table} SET "memberGate" = $1 WHERE id = $2`,
    clean,
    id,
  );
  return clean;
}

export async function memberHasBenefit(supporterId: string, creatorId: string, benefit: BenefitId) {
  await ensureBenefitColumn();
  const membership = await prisma.memberships.findUnique({
    where: { supporterId_creatorId: { supporterId, creatorId } },
    select: {
      status: true,
      currentPeriodEnd: true,
      holdUntil: true,
      graceUntil: true,
      tierVersionId: true,
      tierId: true,
      tier_versions: { select: { resolvedBenefits: true } },
    },
  });
  if (!membership || !hasMembershipRights(membership)) return false;
  if (membership.tier_versions?.resolvedBenefits) {
    return normalizeBenefits(membership.tier_versions.resolvedBenefits).includes(benefit);
  }
  const oldest = await prisma.tier_versions.findFirst({
    where: { tierId: membership.tierId },
    orderBy: { createdAt: "asc" },
    select: { id: true, resolvedBenefits: true },
  });
  if (!oldest) return false;
  await prisma.memberships.updateMany({
    where: { supporterId, creatorId, tierVersionId: null },
    data: { tierVersionId: oldest.id, updatedAt: new Date() },
  });
  return normalizeBenefits(oldest.resolvedBenefits).includes(benefit);
}

export async function memberDiscountPercent(supporterId: string, creatorId: string) {
  const allowed = await memberHasBenefit(supporterId, creatorId, "DISCOUNT");
  return allowed ? MEMBER_DISCOUNT_PERCENT : 0;
}

export async function memberProductAccess(params: {
  userId?: string | null;
  creatorId?: string | null;
  rewardId: string;
  listPrice: number;
  isOwner?: boolean;
}) {
  const gate = await loadMemberGate("rewards", params.rewardId);
  if (params.isOwner) return { gate, canBuy: true, payable: params.listPrice, discountPercent: 0 };
  if (gate === "PRODUCT") {
    const allowed = Boolean(
      params.userId && params.creatorId && await memberHasBenefit(params.userId, params.creatorId, "PRODUCT"),
    );
    if (!allowed) return { gate, canBuy: false, payable: params.listPrice, discountPercent: 0 };
  }
  const discountPercent = params.userId && params.creatorId
    ? await memberDiscountPercent(params.userId, params.creatorId)
    : 0;
  const payable = discountPercent > 0
    ? checkoutFloor(params.listPrice, discountPercent, MIN_DONATION_AMOUNT)
    : params.listPrice;
  return { gate, canBuy: true, payable, discountPercent };
}

export async function maskHighResAssets<T extends { rewardId?: string | null; assetUrl?: string | null; licenseKey?: string | null }>(
  userId: string,
  items: T[],
): Promise<Array<T & { highResLocked?: boolean }>> {
  const ids = items.map((item) => item.rewardId).filter((id): id is string => Boolean(id));
  if (!ids.length) return items;
  const gates = await loadMemberGates("rewards", ids);
  const sellers = await prisma.rewards.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      campaigns: { select: { creatorId: true } },
      projects: { select: { creatorId: true } },
    },
  });
  const sellerOf = new Map(sellers.map((row) => [row.id, row.campaigns?.creatorId || row.projects?.creatorId || null]));
  const masked: Array<T & { highResLocked?: boolean }> = [];
  for (const item of items) {
    const gate = item.rewardId ? gates.get(item.rewardId) : null;
    if (gate !== "HIGHRES" || !item.rewardId) {
      masked.push(item);
      continue;
    }
    const creatorId = sellerOf.get(item.rewardId);
    const allowed = Boolean(creatorId && await memberHasBenefit(userId, creatorId, "HIGHRES"));
    masked.push(allowed ? item : { ...item, assetUrl: null, licenseKey: null, highResLocked: true });
  }
  return masked;
}
