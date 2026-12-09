import { prisma } from "@/lib/prisma";
import { getEscrowBankAccount } from "@/lib/payment/escrow-account";
import { readIntegrationSettings } from "@/lib/integration-settings";
import { planGroupSettlement } from "@/lib/payment/cart-group";
import { classifyIncomingCredit } from "@/lib/payment/bank-credit-record";
import { retryStuckDigital } from "@/lib/payment/retry-digital";
import { settlePledgeAsPaid, settlePledgeGroupAsPaid } from "@/lib/payment/settle-pledge";

export function extractTransferCode(content: string) {
  const compact = content.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const match = compact.match(/TUTE[A-Z0-9]{10}/);
  return match?.[0] || null;
}

export async function bankCreditAuthorized(header: string | null) {
  const settings = await readIntegrationSettings();
  const expected = (settings.sepayWebhookApiKey || process.env.SEPAY_WEBHOOK_API_KEY || "").trim();
  if (!expected || !header?.startsWith("Apikey ")) return false;
  const given = header.slice("Apikey ".length);
  if (given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < given.length; i += 1) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

const GROUP_REASON = "SePay reports the money is in the intermediary account, matching the description and cart total";

async function ensureDigitalDelivered(checkoutGroupId: string) {
  let remaining = 1;
  for (let attempt = 0; attempt < 3 && remaining > 0; attempt += 1) {
    remaining = await retryStuckDigital({ checkoutGroupId, take: 50 });
  }
  return remaining > 0;
}

async function settleCheckoutGroupLegacy(
  ids: string[],
  base: string,
) {
  for (const id of ids) {
    const result = await settlePledgeAsPaid(id, {
      transactionId: base ? `${base}:${id}` : undefined,
      reason: GROUP_REASON,
    });
    if (result.ok) continue;
    const current = await prisma.pledges.findUnique({ where: { id }, select: { status: true } });
    if (current?.status === "SUCCESS") continue;
    return { success: false as const, reason: result.reason };
  }
  return { success: true as const, pledgeIds: ids };
}

async function settleCheckoutGroup(
  anchor: { id: string; checkoutGroupId: string },
  body: { id?: number | string; transferAmount?: number | string; referenceCode?: string },
) {
  const lines = await prisma.pledges.findMany({
    where: { checkoutGroupId: anchor.checkoutGroupId },
    select: { id: true, status: true, paymentProvider: true, chargeAmount: true },
  });
  const paid = Math.round(Number(body.transferAmount));
  const plan = planGroupSettlement(lines, paid);
  if (plan.action === "already-settled") {
    return { success: true as const, skipped: "already-settled" as const, pledgeId: anchor.id, checkoutGroupId: anchor.checkoutGroupId };
  }
  if (plan.action === "amount-mismatch") {
    return { success: true as const, ignored: "amount-mismatch" as const, expected: plan.expected, paid: plan.paid, checkoutGroupId: anchor.checkoutGroupId, pledgeId: anchor.id };
  }
  if (plan.action !== "settle") return { success: true as const, ignored: "not-pending" as const, pledgeId: anchor.id, checkoutGroupId: anchor.checkoutGroupId };

  const base = body.referenceCode || (body.id ? `SEPAY-${body.id}` : "");
  const settings = await readIntegrationSettings();
  if (settings.cartGroupSettleLegacy) {
    const legacy = await settleCheckoutGroupLegacy(plan.ids, base);
    if (!legacy.success) return legacy;
    return { success: true as const, pledgeId: anchor.id, pledgeIds: plan.ids, checkoutGroupId: anchor.checkoutGroupId };
  }

  const settled = await settlePledgeGroupAsPaid([...plan.ids].sort((a, b) => a.localeCompare(b)), {
    base,
    reason: GROUP_REASON,
  });
  if (!settled.ok) return { success: false as const, reason: settled.reason };
  if ("skipped" in settled) {
    return { success: true as const, skipped: "already-settled" as const, pledgeId: anchor.id, checkoutGroupId: anchor.checkoutGroupId };
  }
  return { success: true as const, pledgeId: anchor.id, pledgeIds: plan.ids, checkoutGroupId: anchor.checkoutGroupId };
}

async function applyBankCreditCore(body: {
  id?: number | string;
  transferType?: string;
  transferAmount?: number | string;
  content?: string;
  accountNumber?: string;
  referenceCode?: string;
}) {
  if (String(body.transferType || "").toLowerCase() !== "in") {
    return { success: true as const, ignored: "not-incoming" as const };
  }
  const escrow = await getEscrowBankAccount();
  if (body.accountNumber && escrow.accountNumber && body.accountNumber !== escrow.accountNumber) {
    return { success: true as const, ignored: "other-account" as const };
  }
  const code = extractTransferCode(String(body.content || ""));
  if (!code) return { success: true as const, ignored: "no-code" as const };

  const pledge = await prisma.pledges.findUnique({ where: { transferCode: code } });
  if (!pledge) return { success: true as const, ignored: "no-pledge" as const };
  if (pledge.paymentProvider === "COD") return { success: true as const, ignored: "cod" as const };
  if (pledge.checkoutGroupId) return settleCheckoutGroup({ id: pledge.id, checkoutGroupId: pledge.checkoutGroupId }, body);
  if (pledge.status === "SUCCESS") return { success: true as const, skipped: "already-settled" as const, pledgeId: pledge.id };
  if (pledge.status !== "PENDING") return { success: true as const, ignored: "not-pending" as const, pledgeId: pledge.id };

  const paid = Math.round(Number(body.transferAmount));
  const expected = Math.round(Number(pledge.chargeAmount || pledge.totalAmount));
  if (!Number.isFinite(paid) || paid !== expected) {
    return { success: true as const, ignored: "amount-mismatch" as const, expected, paid, pledgeId: pledge.id };
  }

  const result = await settlePledgeAsPaid(pledge.id, {
    transactionId: body.referenceCode || (body.id ? `SEPAY-${body.id}` : pledge.transactionId),
    reason: "SePay reports the money is in the intermediary account, matching the description and amount",
  });
  if (!result.ok) return { success: false as const, reason: result.reason };
  return { success: true as const, pledgeId: pledge.id };
}

function sepayKey(body: { id?: number | string }) {
  if (body.id == null || String(body.id).trim() === "") return null;
  return String(body.id);
}

async function rememberCredit(
  body: {
    id?: number | string;
    transferAmount?: number | string;
    content?: string;
    referenceCode?: string;
  },
  result: {
    success: boolean;
    ignored?: string;
    skipped?: string;
    paid?: number;
    expected?: number;
    pledgeId?: string;
    pledgeIds?: string[];
    checkoutGroupId?: string;
  },
  transferCode: string | null,
) {
  const classified = classifyIncomingCredit(result);
  if (!classified || classified.outcome === "DUPLICATE") return;
  try {
    await prisma.bank_transactions.create({
      data: {
        id: crypto.randomUUID(),
        sepayId: sepayKey(body) || `anon-${crypto.randomUUID()}`,
        referenceCode: body.referenceCode || null,
        amount: Math.round(Number(body.transferAmount) || 0),
        expectedAmount: result.expected == null || !Number.isFinite(Number(result.expected)) ? null : Math.round(Number(result.expected)),
        content: body.content || null,
        transferCode,
        pledgeId: result.pledgeId || null,
        checkoutGroupId: result.checkoutGroupId || null,
        outcome: classified.outcome,
        reviewStatus: classified.reviewStatus,
        rawPayload: JSON.stringify(body),
        updatedAt: new Date(),
      },
    });
  } catch (error) {
    if ((error as { code?: string }).code !== "P2002") {
      console.error("[BANK CREDIT] could not record the transaction", error instanceof Error ? error.message : "unknown");
    }
  }
}

export async function applyBankCredit(body: {
  id?: number | string;
  transferType?: string;
  transferAmount?: number | string;
  content?: string;
  accountNumber?: string;
  referenceCode?: string;
}) {
  const transferCode = extractTransferCode(String(body.content || ""));
  const key = sepayKey(body);
  if (key) {
    const existing = await prisma.bank_transactions.findUnique({ where: { sepayId: key } });
    if (existing) {
      if (existing.checkoutGroupId && await ensureDigitalDelivered(existing.checkoutGroupId)) {
        return { success: false as const, reason: "digital-pending" as const, pledgeId: existing.pledgeId || undefined };
      }
      return { success: true as const, skipped: "duplicate" as const, pledgeId: existing.pledgeId || undefined };
    }
  }

  const result = await applyBankCreditCore(body);
  if (!result.success) return result;
  const groupId = "checkoutGroupId" in result ? result.checkoutGroupId : undefined;
  if (groupId && await ensureDigitalDelivered(groupId)) {
    return { success: false as const, reason: "digital-pending" as const, pledgeId: "pledgeId" in result ? result.pledgeId : undefined };
  }
  await rememberCredit(body, result, transferCode);
  if ("checkoutGroupId" in result) {
    const { checkoutGroupId: _omit, ...publicResult } = result;
    return publicResult;
  }
  return result;
}
