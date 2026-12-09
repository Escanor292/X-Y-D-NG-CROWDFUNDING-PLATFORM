import { prisma } from "@/lib/prisma";
import { Decimal } from "@prisma/client/runtime/library";
import { buildTransferContent, getEscrowBankAccount } from "@/lib/payment/escrow-account";
import { MIN_DONATION_AMOUNT } from "@/lib/payment/pledge-charge";
import {
  addBillingPeriod,
  MAX_ACTIVE_TIERS,
  normalizeInterval,
  type BillingInterval,
} from "@/lib/membership-interval";
import { normalizeBenefits } from "@/lib/membership-benefits";
import { latestTierVersion, publishTierVersion } from "@/lib/membership-versions";
import {
  MEMBERSHIP_GRACE_MS,
  MEMBERSHIP_HOLD_MS,
  effectiveMembershipState,
  hasMembershipRights,
  holdStillOpen,
  proratedUpgradeAmount,
  renewWindowOpen,
  seatsUsed,
  type SeatRow,
} from "@/lib/membership-state";

export { MAX_ACTIVE_TIERS, hasMembershipRights, effectiveMembershipState };

export function canPublishTiers(user: { role?: string | null; isAdmin?: boolean | null }) {
  return user.role === "CREATOR" || user.role === "ADMIN" || user.isAdmin === true;
}

const seatSelect = {
  id: true,
  tierId: true,
  pendingTierId: true,
  pendingKind: true,
  status: true,
  currentPeriodEnd: true,
  holdUntil: true,
  graceUntil: true,
} as const;

async function transferView(pledge: { id: string; amount: unknown; transactionId: string }, transferContent: string, extra: Record<string, unknown>) {
  const escrow = await getEscrowBankAccount();
  return {
    pledgeId: pledge.id,
    amount: Number(pledge.amount),
    transactionId: pledge.transactionId,
    transferContent,
    bankName: escrow.bankName,
    accountNumber: escrow.accountNumber,
    accountHolder: escrow.accountHolder,
    confirmationUrl: `/payment-success?ref=${encodeURIComponent(pledge.transactionId)}`,
    activated: false,
    ...extra,
  };
}

async function seatRows(creatorId: string, tx: typeof prisma = prisma) {
  return tx.memberships.findMany({ where: { creatorId }, select: seatSelect });
}

function seatFree(rows: SeatRow[], tierId: string, limit: number | null, exceptId?: string | null) {
  if (!limit || limit < 1) return true;
  return seatsUsed(rows, tierId, exceptId) < limit;
}

async function lockCreatorTiers(tx: typeof prisma, creatorId: string) {
  await tx.$queryRawUnsafe(
    `SELECT id FROM support_tiers WITH (UPDLOCK, HOLDLOCK) WHERE creatorId = $1`,
    creatorId,
  );
}

async function supersedeOpenPledge(tx: typeof prisma, pledgeId: string | null | undefined, now: Date) {
  if (!pledgeId) return;
  await tx.pledges.updateMany({
    where: { id: pledgeId, status: "PENDING" },
    data: { status: "FAILED", cancellationReason: "Replaced by a new order", updatedAt: now },
  });
}

export async function heldSeatsByTier(creatorId: string, tierIds: string[]) {
  const rows = await seatRows(creatorId);
  const map = new Map<string, number>();
  for (const tierId of tierIds) map.set(tierId, seatsUsed(rows, tierId));
  return map;
}

async function ensureVersion(tierId: string) {
  return (await latestTierVersion(tierId)) || publishTierVersion(tierId);
}

export async function createMembershipPledge(params: {
  userId: string;
  email: string;
  name: string;
  tierId: string;
  isAnonymous: boolean;
  showNameToCreator?: boolean;
  ipAddress: string;
  intent?: "join" | "renew" | "upgrade" | "downgrade";
}) {
  const intent = params.intent || "join";
  const tier = await prisma.support_tiers.findUnique({
    where: { id: params.tierId },
    include: { users: { select: { id: true, name: true, displayName: true } } },
  });
  if (!tier) return { ok: false as const, status: 404, error: "Gói hỗ trợ này không còn mở" };
  if (tier.creatorId === params.userId) {
    return { ok: false as const, status: 400, error: "Bạn không thể tự hỗ trợ dài hạn cho chính mình" };
  }
  const amount = Number(tier.amount);
  if (!Number.isFinite(amount) || amount < MIN_DONATION_AMOUNT) {
    return { ok: false as const, status: 400, error: "Gói hỗ trợ không hợp lệ" };
  }
  const version = await ensureVersion(tier.id);
  if (!version) return { ok: false as const, status: 500, error: "Không tạo được phiên bản gói" };
  const now = new Date();
  const holdUntil = new Date(now.getTime() + MEMBERSHIP_HOLD_MS);

  return prisma.$transaction(async (tx) => {
    await lockCreatorTiers(tx as typeof prisma, tier.creatorId);
    const lockedTier = await tx.support_tiers.findUnique({ where: { id: tier.id } });
    const lockedVersion = await tx.tier_versions.findFirst({ where: { tierId: tier.id }, orderBy: { createdAt: "desc" } });
    if (!lockedTier || !lockedVersion) return { ok: false as const, status: 500, error: "Không tạo được phiên bản gói" };
    const liveAmount = Number(lockedTier.amount);
    const current = await tx.memberships.findUnique({
      where: { supporterId_creatorId: { supporterId: params.userId, creatorId: tier.creatorId } },
      include: { tier_versions: true, support_tiers: { select: { interval: true, amount: true, title: true } } },
    });
    const state = current ? effectiveMembershipState(current, now) : "ENDED";
    const rows = await seatRows(tier.creatorId, tx as typeof prisma);
    const limit = lockedVersion.seatLimit ?? null;

    if (intent === "downgrade") {
      if (state !== "ACTIVE" || !current) {
        return { ok: false as const, status: 409, error: "Chỉ hạ gói khi kỳ hiện tại còn hiệu lực" };
      }
      const oldAmount = Number(current.tier_versions?.amount ?? current.support_tiers.amount);
      if (Number(lockedVersion.amount) >= oldAmount) {
        return { ok: false as const, status: 400, error: "Để hạ gói, hãy chọn gói rẻ hơn" };
      }
      if (!lockedTier.isActive) return { ok: false as const, status: 409, error: "Gói này không còn bán" };
      await supersedeOpenPledge(tx as typeof prisma, current.pendingPledgeId, now);
      await tx.memberships.update({
        where: { id: current.id },
        data: {
          pendingTierId: lockedTier.id,
          pendingVersionId: lockedVersion.id,
          pendingKind: "DOWNGRADE",
          pendingPledgeId: null,
          holdUntil: null,
          updatedAt: now,
        },
      });
      return {
        ok: true as const,
        intent: "downgrade" as const,
        activated: false,
        message: `Từ kỳ tiếp theo bạn chuyển sang ${lockedTier.title}. Giá của kỳ đó được chốt khi bạn gia hạn. Kỳ hiện tại giữ nguyên, không hoàn tiền.${current.pendingPledgeId ? " Lệnh chuyển khoản đang mở đã bị hủy." : ""}`,
      };
    }

    if (intent === "upgrade") {
      if (state !== "ACTIVE" || !current?.currentPeriodEnd) {
        return { ok: false as const, status: 409, error: "Chỉ nâng cấp khi kỳ hiện tại còn hiệu lực" };
      }
      if (!lockedTier.isActive) return { ok: false as const, status: 409, error: "Gói này không còn bán" };
      if (current.pendingKind === "UPGRADE" && current.pendingTierId === lockedTier.id && current.pendingPledgeId) {
        const open = await tx.pledges.findUnique({ where: { id: current.pendingPledgeId }, select: { id: true, amount: true, transactionId: true, status: true } });
        if (open?.status === "PENDING") {
          const seatHeld = holdStillOpen(current.holdUntil, now);
          return {
            ok: true as const,
            ...(await transferView(open, buildTransferContent(open.id), {
              intent: "upgrade",
              holdUntil: current.holdUntil?.toISOString() || null,
              tierTitle: lockedTier.title,
              reused: true,
              message: seatHeld
                ? "The upgrade order is still open. Transfer the exact amount and reference."
                : "The upgrade order can still receive money, but the new plan spot was released. If a spot is open, the upgrade goes through; if not, request a refund.",
            })),
          };
        }
      }
      const oldAmount = Number(current.tier_versions?.amount ?? current.support_tiers.amount);
      const start = current.currentPeriodStart || new Date(current.currentPeriodEnd.getTime() - 30 * 24 * 60 * 60 * 1000);
      const due = proratedUpgradeAmount(oldAmount, liveAmount, start, current.currentPeriodEnd, now);
      if (due <= 0) return { ok: false as const, status: 400, error: "Gói này không cao hơn gói hiện tại của bạn" };
      if (!seatFree(rows, lockedTier.id, limit, current.id)) {
        return { ok: false as const, status: 409, error: "Gói này đã đủ số hội viên" };
      }
      await supersedeOpenPledge(tx as typeof prisma, current.pendingPledgeId, now);
      const pledge = await createPendingPledge(tx as typeof prisma, { ...params, amount: due, tierId: lockedTier.id, action: "UPGRADE", now });
      await tx.memberships.update({
        where: { id: current.id },
        data: {
          pendingTierId: lockedTier.id,
          pendingVersionId: lockedVersion.id,
          pendingKind: "UPGRADE",
          pendingPledgeId: pledge.id,
          holdUntil,
          updatedAt: now,
        },
      });
      return {
        ok: true as const,
        ...(await transferView(pledge, buildTransferContent(pledge.id), {
          intent: "upgrade",
          holdUntil: holdUntil.toISOString(),
          tierTitle: lockedTier.title,
          creatorName: tier.users.displayName || tier.users.name,
          message: `Upgrade to ${lockedTier.title} and keep the same end date. Transfer ${due.toLocaleString("vi-VN")}₫ before ${holdUntil.toLocaleString("vi-VN")}.`,
        })),
      };
    }

    if (intent === "renew") {
      if (!current || (state !== "ACTIVE" && state !== "GRACE")) {
        return { ok: false as const, status: 409, error: "Không có kỳ để gia hạn" };
      }
      if (state === "ACTIVE" && !renewWindowOpen(current.currentPeriodEnd, now)) {
        return { ok: false as const, status: 409, error: "Chỉ gia hạn được từ 14 ngày trước khi kỳ kết thúc" };
      }
      const renewTierId = current.pendingKind === "DOWNGRADE" && current.pendingTierId ? current.pendingTierId : lockedTier.id;
      const renewTier = renewTierId === lockedTier.id
        ? lockedTier
        : await tx.support_tiers.findUnique({ where: { id: renewTierId } });
      const renewVersion = await tx.tier_versions.findFirst({ where: { tierId: renewTierId }, orderBy: { createdAt: "desc" } });
      if (!renewTier || !renewVersion) return { ok: false as const, status: 409, error: "Không còn phiên bản để gia hạn" };
      if (!renewTier.isActive && !renewVersion.allowRenewWhenPaused) {
        return { ok: false as const, status: 409, error: "Gói đã ngừng cung cấp, không thể gia hạn" };
      }
      if (current.pendingKind === "RENEW" && current.pendingTierId === renewTierId && current.pendingPledgeId) {
        const open = await tx.pledges.findUnique({ where: { id: current.pendingPledgeId }, select: { id: true, amount: true, transactionId: true, status: true } });
        if (open?.status === "PENDING") {
          return {
            ok: true as const,
            ...(await transferView(open, buildTransferContent(open.id), {
              intent: "renew",
              holdUntil: current.holdUntil?.toISOString() || null,
              tierTitle: renewTier.title,
              reused: true,
              message: "The renewal order is still open. The new period starts when the old one ends.",
            })),
          };
        }
      }
      const movingTier = renewTierId !== current.tierId;
      if (movingTier && !seatFree(rows, renewTierId, renewVersion.seatLimit ?? null, current.id)) {
        return { ok: false as const, status: 409, error: "Gói cho kỳ tiếp theo đã đủ chỗ" };
      }
      const renewAmount = Number(renewVersion.amount);
      await supersedeOpenPledge(tx as typeof prisma, current.pendingPledgeId, now);
      const pledge = await createPendingPledge(tx as typeof prisma, { ...params, amount: renewAmount, tierId: renewTierId, action: "RENEW", now });
      await tx.memberships.update({
        where: { id: current.id },
        data: {
          pendingTierId: renewTierId,
          pendingVersionId: renewVersion.id,
          pendingKind: "RENEW",
          pendingPledgeId: pledge.id,
          holdUntil,
          updatedAt: now,
        },
      });
      return {
        ok: true as const,
        ...(await transferView(pledge, buildTransferContent(pledge.id), {
          intent: "renew",
          holdUntil: holdUntil.toISOString(),
          tierTitle: renewTier.title,
          creatorName: tier.users.displayName || tier.users.name,
          message: `The new term starts when the current one ends. The order is held until ${holdUntil.toLocaleString("vi-VN")}.`,
        })),
      };
    }

    if (!lockedTier.isActive) return { ok: false as const, status: 409, error: "Gói này không còn bán" };
    if (state === "ACTIVE" || state === "GRACE") {
      return { ok: false as const, status: 409, error: "Bạn đã có kỳ hội viên với người gây quỹ này. Hãy nâng cấp hoặc gia hạn." };
    }
    if (current?.pendingPledgeId && current.tierId === lockedTier.id && (state === "PENDING_PAYMENT" || state === "EXPIRED")) {
      const open = await tx.pledges.findUnique({ where: { id: current.pendingPledgeId }, select: { id: true, amount: true, transactionId: true, status: true } });
      if (open?.status === "PENDING") {
        return { ok: true as const, ...(await transferView(open, buildTransferContent(open.id), { intent: "join", holdUntil: current.holdUntil?.toISOString() || null, tierTitle: lockedTier.title, reused: true, message: holdStillOpen(current.holdUntil, now) ? "Lệnh chuyển khoản vẫn đang mở. Quyền lợi mở khi tiền vào tài khoản." : "Lệnh cũ vẫn có thể nhận tiền, nhưng chỗ đã được trả lại. Nếu còn chỗ, quyền lợi sẽ mở; nếu không, hãy yêu cầu hoàn tiền." })) };
      }
    }
    if (!seatFree(rows, lockedTier.id, limit, current?.id)) {
      return { ok: false as const, status: 409, error: "Gói này đã đủ số hội viên" };
    }
    if (current?.pendingPledgeId) await supersedeOpenPledge(tx as typeof prisma, current.pendingPledgeId, now);
    const pledge = await createPendingPledge(tx as typeof prisma, { ...params, amount: liveAmount, tierId: lockedTier.id, action: "JOIN", now });
    const membershipId = current?.id || crypto.randomUUID();
    const data = {
      tierId: lockedTier.id,
      tierVersionId: lockedVersion.id,
      status: "PENDING_PAYMENT" as const,
      currentPeriodStart: null,
      currentPeriodEnd: null,
      graceUntil: null,
      holdUntil,
      pendingTierId: null,
      pendingVersionId: null,
      pendingKind: null,
      pendingPledgeId: pledge.id,
      isAnonymous: params.isAnonymous,
      showNameToCreator: Boolean(params.showNameToCreator),
      updatedAt: now,
    };
    if (current) await tx.memberships.update({ where: { id: current.id }, data });
    else {
      await tx.memberships.create({
        data: { id: membershipId, supporterId: params.userId, creatorId: tier.creatorId, ...data },
      });
    }
    await tx.pledges.update({ where: { id: pledge.id }, data: { membershipId, transferCode: buildTransferContent(pledge.id).replace(/\s/g, ""), updatedAt: now } });
    const content = buildTransferContent(pledge.id);
    return {
      ok: true as const,
      ...(await transferView(pledge, content, {
        intent: "join",
        holdUntil: holdUntil.toISOString(),
        tierTitle: tier.title,
        creatorName: tier.users.displayName || tier.users.name,
        message: `Chỗ của bạn được giữ đến ${holdUntil.toLocaleString("vi-VN")}. Quyền lợi mở khi tiền vào tài khoản.`,
      })),
    };
  });
}

async function createPendingPledge(tx: typeof prisma, params: {
  userId: string;
  email: string;
  name: string;
  isAnonymous: boolean;
  ipAddress: string;
  amount: number;
  tierId: string;
  action: "JOIN" | "RENEW" | "UPGRADE";
  now: Date;
}) {
  const pledge = await tx.pledges.create({
    data: {
      id: crypto.randomUUID(),
      userId: params.userId,
      campaignId: null,
      rewardId: null,
      amount: new Decimal(params.amount),
      tipAmount: new Decimal(0),
      vatAmount: new Decimal(0),
      platformFee: new Decimal(0),
      totalAmount: new Decimal(params.amount),
      depositAmount: new Decimal(0),
      chargeAmount: new Decimal(params.amount),
      orderTotalAmount: new Decimal(params.amount),
      remainingAmount: new Decimal(0),
      paidAmount: new Decimal(0),
      accountingAmount: new Decimal(0),
      email: params.email,
      displayName: params.isAnonymous ? "Anonymous supporter" : params.name.slice(0, 120),
      isAnonymous: params.isAnonymous,
      quantity: 1,
      fulfillmentStatus: "NOT_APPLICABLE",
      ipAddress: params.ipAddress,
      paymentProvider: "BANK_ESCROW",
      transactionId: `ESCROW-${crypto.randomUUID()}`,
      status: "PENDING",
      pledgeKind: "MEMBERSHIP",
      membershipAction: params.action,
      tierId: params.tierId,
      updatedAt: params.now,
    },
    select: { id: true, amount: true, transactionId: true },
  });
  const transferContent = buildTransferContent(pledge.id);
  await tx.pledges.update({
    where: { id: pledge.id },
    data: { transferCode: transferContent.replace(/\s/g, ""), updatedAt: params.now },
  });
  return pledge;
}

export async function activateMembershipFromPledge(pledgeId: string) {
  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
    select: {
      id: true,
      userId: true,
      status: true,
      pledgeKind: true,
      membershipAction: true,
      tierId: true,
      isAnonymous: true,
      periodEnd: true,
      refundStatus: true,
      support_tiers: { select: { id: true, creatorId: true, interval: true } },
    },
  });
  if (!pledge || pledge.status !== "SUCCESS" || pledge.pledgeKind !== "MEMBERSHIP" || !pledge.userId || !pledge.tierId || !pledge.support_tiers) {
    return false;
  }
  if (pledge.refundStatus === "REQUESTED" || pledge.refundStatus === "PROCESSING" || pledge.refundStatus === "COMPLETED") return false;
  if (pledge.periodEnd) return true;
  const action = pledge.membershipAction || "JOIN";
  const now = new Date();
  return prisma.$transaction(async (tx) => {
    await lockCreatorTiers(tx as typeof prisma, pledge.support_tiers!.creatorId);
    const membership = await tx.memberships.findUnique({
      where: { supporterId_creatorId: { supporterId: pledge.userId!, creatorId: pledge.support_tiers!.creatorId } },
    });
    if (!membership) return false;
    const currentPledge = await tx.pledges.findUnique({ where: { id: pledge.id }, select: { refundStatus: true, periodEnd: true } });
    if (currentPledge?.periodEnd) return true;
    if (currentPledge?.refundStatus === "REQUESTED" || currentPledge?.refundStatus === "PROCESSING" || currentPledge?.refundStatus === "COMPLETED") return false;
    if (membership.pendingPledgeId && membership.pendingPledgeId !== pledge.id) {
      await tx.pledges.update({ where: { id: pledge.id }, data: { refundStatus: "REQUESTED", updatedAt: now } });
      return false;
    }

    const reserved = holdStillOpen(membership.holdUntil, now);
    let targetTierId = membership.tierId;
    let targetVersionId = membership.tierVersionId;
    if (action === "UPGRADE" || action === "RENEW") {
      targetTierId = membership.pendingTierId || (action === "RENEW" ? membership.tierId : pledge.tierId!);
      targetVersionId = membership.pendingVersionId || membership.tierVersionId;
    } else {
      targetTierId = membership.tierId;
      targetVersionId = membership.tierVersionId;
    }
    const targetVersion = targetVersionId ? await tx.tier_versions.findUnique({ where: { id: targetVersionId } }) : null;
    const interval = normalizeInterval(targetVersion?.interval || pledge.support_tiers!.interval);
    const rows = await seatRows(pledge.support_tiers!.creatorId, tx as typeof prisma);
    const limit = targetVersion?.seatLimit ?? null;
    const state = effectiveMembershipState(membership, now);

    async function refuse(expireJoin: boolean) {
      await tx.pledges.update({ where: { id: pledge!.id }, data: { refundStatus: "REQUESTED", updatedAt: now } });
      if (expireJoin) {
        await tx.memberships.update({
          where: { id: membership!.id },
          data: { status: "EXPIRED", holdUntil: null, pendingPledgeId: null, updatedAt: now },
        });
      } else if (membership!.pendingPledgeId === pledge!.id) {
        await tx.memberships.update({
          where: { id: membership!.id },
          data: { pendingTierId: null, pendingVersionId: null, pendingKind: null, pendingPledgeId: null, holdUntil: null, updatedAt: now },
        });
      }
      return false;
    }

    if (action === "UPGRADE") {
      if (state !== "ACTIVE") return refuse(false);
      if (!reserved && !seatFree(rows, targetTierId, limit, membership.id)) return refuse(false);
    } else if (action === "RENEW") {
      const moving = targetTierId !== membership.tierId;
      const keepsSeat = (state === "ACTIVE" || state === "GRACE") && !moving;
      if (!keepsSeat && !seatFree(rows, targetTierId, limit, membership.id)) return refuse(false);
      if (!reserved && targetVersion) {
        const targetTier = await tx.support_tiers.findUnique({ where: { id: targetTierId }, select: { isActive: true } });
        if (targetTier && !targetTier.isActive && !targetVersion.allowRenewWhenPaused) return refuse(false);
      }
    } else if (!reserved && !seatFree(rows, targetTierId, limit, membership.id)) {
      return refuse(true);
    }

    if (action === "UPGRADE") {
      const claimed = await tx.pledges.updateMany({
        where: { id: pledge.id, periodEnd: null, refundStatus: { notIn: ["REQUESTED", "PROCESSING", "COMPLETED"] } },
        data: { membershipId: membership.id, periodStart: membership.currentPeriodStart, periodEnd: membership.currentPeriodEnd, updatedAt: now },
      });
      if (claimed.count !== 1) return true;
      await tx.memberships.update({
        where: { id: membership.id },
        data: {
          tierId: targetTierId,
          tierVersionId: targetVersionId,
          pendingTierId: null,
          pendingVersionId: null,
          pendingKind: null,
          pendingPledgeId: null,
          holdUntil: null,
          updatedAt: now,
        },
      });
      return true;
    }

    const base = action === "RENEW" && membership.currentPeriodEnd ? membership.currentPeriodEnd : now;
    let periodEnd = addBillingPeriod(base, interval as BillingInterval);
    if (periodEnd.getTime() <= now.getTime()) periodEnd = addBillingPeriod(now, interval as BillingInterval);
    const periodStart = action === "RENEW" ? base : now;
    const claimed = await tx.pledges.updateMany({
      where: { id: pledge.id, periodEnd: null, refundStatus: { notIn: ["REQUESTED", "PROCESSING", "COMPLETED"] } },
      data: { membershipId: membership.id, periodStart, periodEnd, updatedAt: now },
    });
    if (claimed.count !== 1) return true;
    await tx.memberships.update({
      where: { id: membership.id },
      data: {
        tierId: targetTierId,
        tierVersionId: targetVersionId,
        status: "ACTIVE",
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
        graceUntil: new Date(periodEnd.getTime() + MEMBERSHIP_GRACE_MS),
        holdUntil: null,
        pendingTierId: null,
        pendingVersionId: null,
        pendingKind: null,
        pendingPledgeId: null,
        updatedAt: now,
      },
    });
    return true;
  });
}

export function memberBenefitList(resolved: unknown) {
  return normalizeBenefits(resolved);
}
