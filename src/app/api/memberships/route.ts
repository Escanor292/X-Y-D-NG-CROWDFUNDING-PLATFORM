import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createMembershipPledge, effectiveMembershipState } from "@/lib/membership";
import { buildVietQrImageUrl, getEscrowBankAccount } from "@/lib/payment/escrow-account";
import { simulationApplies } from "@/lib/payment/simulate-checkout";

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const rows = await prisma.memberships.findMany({
    where: { supporterId: userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      creatorId: true,
      status: true,
      currentPeriodEnd: true,
      currentPeriodStart: true,
      graceUntil: true,
      holdUntil: true,
      pendingKind: true,
      pendingTierId: true,
      canceledAt: true,
      tierId: true,
      creator: { select: { name: true, displayName: true } },
      support_tiers: { select: { title: true, amount: true, interval: true } },
      tier_versions: { select: { resolvedBenefits: true, amount: true, interval: true, customPerks: true } },
      pending_version: { select: { amount: true } },
      pending_tier: { select: { title: true } },
    },
  });
  return NextResponse.json({
    memberships: rows.map((row) => ({
      id: row.id,
      creatorId: row.creatorId,
      creatorName: row.creator.displayName || row.creator.name,
      tierId: row.tierId,
      tierTitle: row.support_tiers.title,
      amount: Number(row.tier_versions?.amount ?? row.support_tiers.amount),
      interval: row.tier_versions?.interval || row.support_tiers.interval,
      status: effectiveMembershipState(row),
      currentPeriodStart: row.currentPeriodStart?.toISOString() || null,
      currentPeriodEnd: row.currentPeriodEnd?.toISOString() || null,
      graceUntil: row.graceUntil?.toISOString() || null,
      holdUntil: row.holdUntil?.toISOString() || null,
      remind: !row.canceledAt,
      pendingKind: row.pendingKind,
      pendingTierId: row.pendingTierId,
      pendingTierTitle: row.pending_tier?.title || null,
      benefits: Array.isArray(row.tier_versions?.resolvedBenefits) ? row.tier_versions?.resolvedBenefits : [],
      customPerks: row.tier_versions?.customPerks || null,
    })),
  });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  const user = session?.user as { id?: string; email?: string | null; name?: string | null } | undefined;
  if (!user?.id) return NextResponse.json({ error: "Log in to give ongoing support" }, { status: 401 });
  const email = user.email?.trim().toLowerCase() || "";
  if (!email) return NextResponse.json({ error: "Account has no email to receive documents" }, { status: 400 });

  const body = await request.json().catch(() => null);
  const tierId = typeof body?.tierId === "string" ? body.tierId.trim() : "";
  if (!tierId) return NextResponse.json({ error: "Missing support tier" }, { status: 400 });

  const result = await createMembershipPledge({
    userId: user.id,
    email,
    name: user.name?.trim() || "Supporter",
    tierId,
    isAnonymous: body?.isAnonymous === true,
    showNameToCreator: body?.showNameToCreator === true,
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown",
    intent: body?.intent === "renew" || body?.intent === "upgrade" || body?.intent === "downgrade" ? body.intent : "join",
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  if ("transferContent" in result && await simulationApplies(user)) {
    return NextResponse.json({
      ...result,
      simulated: true,
      qrUrl: buildVietQrImageUrl({ amount: Number(result.amount), addInfo: result.transferContent, account: await getEscrowBankAccount() }),
      message: "Choose a saved card, add a new card, or scan VietQR. Confirm when you want to unlock access. No real money is charged.",
    });
  }
  return NextResponse.json(result);
}

export async function PATCH(request: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const creatorId = typeof body?.creatorId === "string" ? body.creatorId.trim() : "";
  if (!creatorId) return NextResponse.json({ error: "Missing contribution recipient" }, { status: 400 });
  if (body?.resume === true) {
    const resumed = await prisma.memberships.updateMany({
      where: { supporterId: userId, creatorId, status: { in: ["ACTIVE", "GRACE", "PAST_DUE"] }, canceledAt: { not: null } },
      data: { canceledAt: null, updatedAt: new Date() },
    });
    if (resumed.count !== 1) return NextResponse.json({ error: "Renewal reminders are already on" }, { status: 404 });
    return NextResponse.json({ ok: true, message: "Renewal reminders are on. The current term stays active until it ends." });
  }
  const updated = await prisma.memberships.updateMany({
    where: { supporterId: userId, creatorId, status: { in: ["ACTIVE", "GRACE", "PAST_DUE"] }, canceledAt: null },
    data: { canceledAt: new Date(), updatedAt: new Date() },
  });
  if (updated.count !== 1) return NextResponse.json({ error: "No active membership" }, { status: 404 });
  return NextResponse.json({ ok: true, message: "Renewal reminders are off. Access lasts until the term ends, then the spot is held for 3 more days." });
}
