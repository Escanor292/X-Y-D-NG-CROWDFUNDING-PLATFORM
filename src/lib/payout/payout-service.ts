import "server-only";
import { Decimal } from "@prisma/client/runtime/library";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { notificationService } from "@/services/db/notification.service";
import { activityLogService } from "@/services/db/activity-log.service";
import { sendTransactionalEmail } from "@/lib/mail";
import { getConfiguredBrandName } from "@/lib/brand-config";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
import {
  LEGACY_WITHDRAWAL_OUTCOMES,
  cleanPayoutBank,
  splitPayoutPledges,
  summarizeLegacyWithdrawals,
  summarizePayout,
  validatePayoutAmount,
  type PayoutBalance,
} from "@/lib/payout/payout-rules";
import { personNamesMatch, type PayoutRequestView } from "@/lib/payout/payout-types";
import { creatorPledgesWhere } from "@/lib/creator-pledges";

/**
 * Creator payouts.
 *
 * Money only becomes withdrawable once `releaseHeldReward` has moved it out of escrow, so this
 * module never touches pledges or accounting — it only reads the balance and records the bank
 * transfer that an admin makes by hand (the same manual rail used for refunds).
 */
export type PayoutStatus = "PENDING" | "APPROVED" | "PAID" | "REJECTED" | "CANCELLED";

type Db = Pick<Prisma.TransactionClient, "pledges" | "payout_requests" | "bank_transactions">;

type PayoutRow = {
  id: string;
  creatorId: string;
  amount: unknown;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  status: string;
  note: string | null;
  transferRef: string | null;
  createdAt: Date;
  reviewedAt: Date | null;
  paidAt: Date | null;
};

function toView(
  row: PayoutRow,
  creator?: { name: string | null; email: string } | null,
  kycName?: string | null,
): PayoutRequestView {
  return {
    id: row.id,
    creatorId: row.creatorId,
    amount: Number(row.amount) || 0,
    bankName: row.bankName,
    bankAccount: row.bankAccount,
    bankHolder: row.bankHolder,
    status: row.status,
    note: row.note,
    transferRef: row.transferRef,
    createdAt: row.createdAt.toISOString(),
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    creatorName: creator?.name ?? null,
    creatorEmail: creator?.email ?? null,
    kycName: kycName ?? null,
    nameMatchesKyc: kycName ? personNamesMatch(row.bankHolder, kycName) : null,
  };
}

/**
 * The ledger view of one creator: what escrow released, what is still held, what is left to pay.
 *
 * All eligibility rules live in `splitPayoutPledges` so refunded, reversed and cash-on-delivery
 * orders can be unit tested: none of that money may become withdrawable.
 */
async function loadBalance(db: Db, creatorId: string): Promise<PayoutBalance> {
  const [pledges, requests, legacyWithdrawals] = await Promise.all([
    db.pledges.findMany({
      where: {
        // Only `status` is filtered in SQL. Refunds, reversals, failed deliveries and cash on
        // delivery are dropped by `splitPayoutPledges`, because a `NOT IN` / `= false` filter on a
        // nullable column also hides rows where that column is NULL — and those orders do earn
        // money. One rule, one place.
        status: { in: ["SUCCESS", "REFUNDED"] },
        ...creatorPledgesWhere(creatorId),
      },
      select: {
        status: true,
        refundStatus: true,
        accountingAmount: true,
        amount: true,
        depositAmount: true,
        cancellationFeeAmount: true,
        isCashOnDelivery: true,
        accountingReversedAt: true,
        fulfillmentStatus: true,
        campaignId: true,
        campaigns: { select: { id: true, feeRate: true } },
        rewards: {
          select: {
            campaigns: { select: { id: true, feeRate: true } },
            projects: { select: { id: true } },
          },
        },
      },
    }),
    db.payout_requests.findMany({ where: { creatorId }, select: { amount: true, status: true } }),
    // The legacy wallets keep their withdrawals in `bank_transactions`; both rails must see each
    // other, otherwise the same earnings could be withdrawn twice.
    db.bank_transactions.findMany({
      where: {
        outcome: { in: [...LEGACY_WITHDRAWAL_OUTCOMES] },
        OR: [{ content: { contains: creatorId } }, { rawPayload: { contains: creatorId } }],
      },
      select: { amount: true, outcome: true, rawPayload: true },
    }),
  ]);

  const { rows, heldInEscrow } = splitPayoutPledges(
    pledges.map((pledge) => {
      const owner = pledge.campaigns ?? pledge.rewards?.campaigns ?? null;
      return {
        status: pledge.status,
        refundStatus: pledge.refundStatus,
        accountingAmount: Number(pledge.accountingAmount) || 0,
        amount: Number(pledge.amount) || 0,
        depositAmount: Number(pledge.depositAmount) || 0,
        cancellationFeeAmount: Number(pledge.cancellationFeeAmount) || 0,
        isCashOnDelivery: pledge.isCashOnDelivery,
        accountingReversedAt: pledge.accountingReversedAt,
        fulfillmentStatus: pledge.fulfillmentStatus,
        campaignId: pledge.campaignId ?? owner?.id ?? pledge.rewards?.projects?.id ?? null,
        feeRate: Number(owner?.feeRate ?? 0),
      };
    }),
  );

  const legacy = summarizeLegacyWithdrawals(legacyWithdrawals);
  const paid =
    requests.filter((request) => request.status === "PAID").reduce((sum, request) => sum + Number(request.amount), 0) +
    legacy.paid;
  const pending =
    requests
      .filter((request) => request.status === "PENDING" || request.status === "APPROVED")
      .reduce((sum, request) => sum + Number(request.amount), 0) + legacy.pending;

  return summarizePayout({ rows, paid, pending, heldInEscrow });
}

/** KYC full name of a creator, used to flag a bank holder that no bank will accept. */
async function kycNameFor(creatorId: string) {
  const kyc = await prisma.kyc_info.findUnique({ where: { userId: creatorId }, select: { fullName: true } });
  return kyc?.fullName ?? null;
}

export async function getCreatorPayoutOverview(creatorId: string) {
  const [balance, requests, kyc] = await Promise.all([
    loadBalance(prisma, creatorId),
    prisma.payout_requests.findMany({ where: { creatorId }, orderBy: { createdAt: "desc" }, take: 50 }),
    kycNameFor(creatorId),
  ]);
  const kycName = kyc ?? null;
  return {
    balance,
    kycName,
    requests: requests.map((row) => toView(row, null, kycName)),
  };
}

export type PayoutResult =
  | { ok: true; request: PayoutRequestView; balance: PayoutBalance; deduped: boolean }
  | { ok: false; error: string; balance?: PayoutBalance };

/**
 * Create a withdrawal request.
 *
 * Runs in a serializable transaction so two tabs (or a double click) cannot both pass the
 * balance check and withdraw the same money. `requestKey` makes a retried request idempotent.
 */
export async function requestPayout(input: {
  creatorId: string;
  amount: unknown;
  bank: unknown;
  requestKey: string;
  note?: string | null;
}): Promise<PayoutResult> {
  const bank = cleanPayoutBank(input.bank);
  if (!bank) {
    return { ok: false, error: "Enter the bank, account number and account holder that should receive the money." };
  }
  const requestKey = String(input.requestKey || "").trim().slice(0, 100);
  if (requestKey.length < 8) {
    return { ok: false, error: "Missing request key, so the request cannot be made safely." };
  }

  const existing = await prisma.payout_requests.findUnique({ where: { requestKey } });
  if (existing) {
    // A key belongs to one creator: never echo another creator's request (and bank details) back.
    if (existing.creatorId !== input.creatorId) {
      return { ok: false, error: "This request key is already in use." };
    }
    const [balance, kycName] = await Promise.all([
      loadBalance(prisma, input.creatorId),
      kycNameFor(input.creatorId),
    ]);
    return { ok: true, request: toView(existing, null, kycName), balance, deduped: true };
  }

  try {
    return await prisma.$transaction(
      async (tx) => {
        const balance = await loadBalance(tx, input.creatorId);
        const checked = validatePayoutAmount(input.amount, balance.withdrawable);
        if (!checked.ok) return { ok: false as const, error: checked.error, balance };

        const waiting = await tx.payout_requests.count({
          where: { creatorId: input.creatorId, status: { in: ["PENDING", "APPROVED"] } },
        });
        if (waiting > 0) {
          return {
            ok: false as const,
            error: "One withdrawal is already waiting for the finance team. Wait for it to be finished before requesting another.",
            balance,
          };
        }

        const created = await tx.payout_requests.create({
          data: {
            id: `PO-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
            creatorId: input.creatorId,
            amount: new Decimal(checked.amount),
            bankName: bank.bankName,
            bankAccount: bank.bankAccount,
            bankHolder: bank.bankHolder,
            status: "PENDING",
            requestKey,
            note: (input.note || "").trim().slice(0, 400) || null,
          },
        });

        const totalPending = balance.totalPending + checked.amount;
        return {
          ok: true as const,
          request: toView(created),
          balance: {
            ...balance,
            totalPending,
            withdrawable: Math.max(0, balance.netEarned - balance.totalPaid - totalPending),
          },
          deduped: false,
        };
      },
      { isolationLevel: "Serializable" },
    );
  } catch (error) {
    if (typeof error === "object" && error && (error as { code?: string }).code === "P2002") {
      const row = await prisma.payout_requests.findUnique({ where: { requestKey } });
      if (row && row.creatorId === input.creatorId) {
        const [balance, kycName] = await Promise.all([
          loadBalance(prisma, input.creatorId),
          kycNameFor(input.creatorId),
        ]);
        return { ok: true, request: toView(row, null, kycName), balance, deduped: true };
      }
      if (row) return { ok: false, error: "This request key is already in use." };
    }
    throw error;
  }
}

export type PayoutReviewResult =
  | { ok: true; request: PayoutRequestView; message: string }
  | { ok: false; error: string };

/** Admin side: approve, reject, or mark an approved request as transferred with its bank reference. */
export async function reviewPayout(input: {
  id: string;
  action: "approve" | "reject" | "mark-paid";
  adminId: string;
  transferRef?: string | null;
  note?: string | null;
}): Promise<PayoutReviewResult> {
  const request = await prisma.payout_requests.findUnique({ where: { id: input.id } });
  if (!request) return { ok: false, error: "Payout request not found." };

  const now = new Date();
  const note = (input.note || "").trim().slice(0, 400) || null;

  if (input.action === "approve") {
    if (request.status !== "PENDING") return { ok: false, error: "Only a pending request can be approved." };
    const updated = await prisma.payout_requests.updateMany({
      where: { id: request.id, status: "PENDING" },
      data: { status: "APPROVED", reviewedBy: input.adminId, reviewedAt: now, updatedAt: now, note: note ?? request.note },
    });
    if (updated.count !== 1) return { ok: false, error: "This request was already handled in another session." };
    await finishReview(request, "APPROVED", input.adminId, note);
    return { ok: true, request: toView({ ...request, status: "APPROVED", reviewedAt: now }), message: "Payout approved." };
  }

  if (input.action === "reject") {
    if (request.status === "PAID" || request.status === "REJECTED") {
      return { ok: false, error: "A paid or rejected request cannot be rejected again." };
    }
    const updated = await prisma.payout_requests.updateMany({
      where: { id: request.id, status: { in: ["PENDING", "APPROVED"] } },
      data: { status: "REJECTED", reviewedBy: input.adminId, reviewedAt: now, updatedAt: now, note: note ?? request.note },
    });
    if (updated.count !== 1) return { ok: false, error: "This request was already handled in another session." };
    await finishReview(request, "REJECTED", input.adminId, note);
    return { ok: true, request: toView({ ...request, status: "REJECTED", reviewedAt: now }), message: "Payout rejected." };
  }

  const transferRef = String(input.transferRef || "").trim().slice(0, 100);
  if (transferRef.length < 4) {
    return { ok: false, error: "Enter the bank transfer reference shown on the receipt." };
  }
  if (request.status !== "APPROVED") {
    return { ok: false, error: "Approve the request before marking it as transferred." };
  }
  const updated = await prisma.payout_requests.updateMany({
    where: { id: request.id, status: "APPROVED" },
    data: {
      status: "PAID",
      transferRef,
      paidAt: now,
      reviewedBy: input.adminId,
      reviewedAt: request.reviewedAt ?? now,
      updatedAt: now,
      note: note ?? request.note,
    },
  });
  if (updated.count !== 1) return { ok: false, error: "This request was already handled in another session." };
  await finishReview(request, "PAID", input.adminId, note, transferRef);
  return {
    ok: true,
    request: toView({ ...request, status: "PAID", transferRef, paidAt: now }),
    message: "Payout marked as transferred.",
  };
}

/**
 * Creator side: drop a request that is still waiting, so a slow review never blocks the wallet.
 * Money is not touched — a pending request was only reserved in `loadBalance`.
 */
export async function cancelPayout(input: { id: string; creatorId: string }): Promise<PayoutReviewResult> {
  const request = await prisma.payout_requests.findUnique({ where: { id: input.id } });
  if (!request || request.creatorId !== input.creatorId) return { ok: false, error: "Payout request not found." };
  if (request.status !== "PENDING") {
    return { ok: false, error: "Only a request that is still waiting can be cancelled." };
  }

  const now = new Date();
  const updated = await prisma.payout_requests.updateMany({
    where: { id: request.id, creatorId: input.creatorId, status: "PENDING" },
    data: { status: "CANCELLED", updatedAt: now },
  });
  if (updated.count !== 1) return { ok: false, error: "This request was already handled in another session." };

  await finishReview(request, "CANCELLED", input.creatorId, null);
  return { ok: true, request: toView({ ...request, status: "CANCELLED" }), message: "Withdrawal cancelled." };
}

const REVIEW_ACTION: Record<PayoutStatus, string> = {
  PENDING: "PAYOUT_PENDING",
  APPROVED: "PAYOUT_APPROVED",
  REJECTED: "PAYOUT_REJECTED",
  PAID: "PAYOUT_PAID",
  CANCELLED: "PAYOUT_CANCELLED",
};

async function emailPayoutUpdate(request: PayoutRow, status: PayoutStatus, note: string | null) {
  try {
    const creator = await prisma.users.findUnique({
      where: { id: request.creatorId },
      select: { email: true, name: true },
    });
    if (!creator?.email) return;

    const brandName = await getConfiguredBrandName();
    const amount = `${Number(request.amount).toLocaleString("vi-VN")}₫`;
    const subject =
      status === "PAID"
        ? `Đã giải ngân: ${amount}`
        : status === "REJECTED"
          ? `Yêu cầu rút bị từ chối: ${amount}`
          : `Yêu cầu rút đã được duyệt: ${amount}`;
    const reason = status === "REJECTED" && note ? `<p><strong>Lý do:</strong> ${escapeHtml(note)}</p>` : "";
    const body =
      status === "PAID"
        ? `<p>Chúng tôi đã chuyển <strong>${escapeHtml(amount)}</strong> tới ${escapeHtml(request.bankName)} · ${escapeHtml(request.bankAccount)}.</p>`
        : status === "REJECTED"
          ? `<p>Yêu cầu rút <strong>${escapeHtml(amount)}</strong> của bạn đã bị từ chối.</p>${reason}`
          : `<p>Yêu cầu rút <strong>${escapeHtml(amount)}</strong> của bạn đã được duyệt và sẽ được chuyển trong thời gian sớm nhất.</p>`;

    await sendTransactionalEmail({
      email: creator.email,
      subject,
      text: `${subject}\n\n${body.replace(/<[^>]+>/g, "")}\n\n${brandName}`,
      html: `<div style="font-family:sans-serif;line-height:1.6">${body}<p>Bạn có thể theo dõi yêu cầu trong ví: /dashboard/creator/payout</p><p>${escapeHtml(brandName)}</p></div>`,
    });
  } catch (error) {
    console.warn("[payout] could not send the payout email", error);
  }
}

async function finishReview(
  request: PayoutRow,
  status: PayoutStatus,
  actorId: string,
  note: string | null,
  transferRef?: string,
) {
  // `audit_logs.entityId` has a foreign key to pledges, so payout rows cannot live there; the
  // activity timeline is the audit trail that actually records them.
  await activityLogService.log({
    userId: actorId,
    action: REVIEW_ACTION[status],
    entityType: "PAYOUT_REQUEST",
    entityId: request.id,
    details: { status, amount: Number(request.amount), transferRef: transferRef || null, note },
  });
  // A cancellation is the creator's own action: no notification or email about their own click.
  if (status === "CANCELLED") return;

  const title =
    status === "PAID" ? "Đã giải ngân" : status === "REJECTED" ? "Yêu cầu rút bị từ chối" : "Yêu cầu rút đã được duyệt";
  const message =
    status === "PAID"
      ? `Chúng tôi đã chuyển ${Number(request.amount).toLocaleString("vi-VN")}₫ tới ${request.bankName} • ${request.bankAccount}.`
      : status === "REJECTED"
        ? note || "Yêu cầu rút tiền của bạn đã bị từ chối. Liên hệ hỗ trợ nếu cần biết chi tiết."
        : `Yêu cầu rút ${Number(request.amount).toLocaleString("vi-VN")}₫ của bạn đã được duyệt và sẽ được chuyển trong thời gian sớm nhất.`;

  notificationService.send({
    userId: request.creatorId,
    type: "SYSTEM",
    title,
    message,
    payload: { href: "/dashboard/creator/payout" },
  });
  void emailPayoutUpdate(request, status, note);
}

const LISTABLE_STATUSES = new Set<string>(["PENDING", "APPROVED", "PAID", "REJECTED", "CANCELLED"]);

export async function listPayoutsForAdmin(status?: string) {
  const rows = await prisma.payout_requests.findMany({
    // An unknown status from the query string must not silently empty the queue.
    where: status && LISTABLE_STATUSES.has(status) ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  const creatorIds = Array.from(new Set(rows.map((row) => row.creatorId)));
  const creators = creatorIds.length
    ? await prisma.users.findMany({
        where: { id: { in: creatorIds } },
        select: { id: true, name: true, email: true, kyc_info: { select: { fullName: true } } },
      })
    : [];
  const byId = new Map(creators.map((creator) => [creator.id, creator]));
  return rows.map((row) => {
    const creator = byId.get(row.creatorId) || null;
    return toView(row, creator, creator?.kyc_info?.fullName ?? null);
  });
}
