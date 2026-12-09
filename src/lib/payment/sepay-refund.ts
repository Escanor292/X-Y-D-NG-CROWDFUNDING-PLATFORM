/**
 * SePay refund rail.
 *
 * SePay can send money back to the account that transferred it, using the incoming
 * transaction id, so a backer never has to type a bank account for a refund.
 *
 * Requirements from SePay:
 * - the money landed in a bank account linked to SePay and SePay enabled refunds on it
 *   (today only VietinBank business accounts; others answer 422 unsupported_bank /
 *   422 not_available),
 * - `X-Idempotency-Key` on every request, or the call is refused with 422.
 *
 * Both are configuration, not code: set SEPAY_BANK_ACCOUNT_ID and SEPAY_REFUND_ENABLED=1
 * once SePay turns the feature on for the escrow account.
 */
import { prisma } from "@/lib/prisma";
import { readIntegrationSettings } from "@/lib/integration-settings";

const SEPAY_API = "https://userapi.sepay.vn/v2";

export type SepayRefundConfig = { bankAccountId: string; apiToken: string };

export async function getSepayRefundConfig(): Promise<SepayRefundConfig | null> {
  const settings = await readIntegrationSettings();
  const bankAccountId = (settings.sepayBankAccountId || process.env.SEPAY_BANK_ACCOUNT_ID || "").trim();
  const apiToken = (settings.sepayApiToken || process.env.SEPAY_API_TOKEN || "").trim();
  const enabled = settings.sepayRefundEnabled || (process.env.SEPAY_REFUND_ENABLED || "").trim() === "1";
  if (!enabled || !bankAccountId || !apiToken) return null;
  return { bankAccountId, apiToken };
}

export async function isSepayRefundConfigured() {
  return (await getSepayRefundConfig()) !== null;
}

/** Same deterministic key per order, so a retry returns the first refund instead of paying twice. */
export function sepayRefundKey(pledgeId: string) {
  return `TUTE-REFUND-${pledgeId}`.slice(0, 100);
}

export type SepayRefundFailure =
  | "no-incoming-transaction"
  | "unsupported-bank"
  | "not-available"
  | "rejected"
  | "network"
  | "not-configured";

export type SepayRefundResult =
  | { ok: true; refundId: string; status: string }
  | { ok: false; code: SepayRefundFailure; message: string };

/**
 * Find the SePay transaction that paid this order. A cart can be paid by one transfer,
 * which is recorded against the checkout group rather than a single pledge.
 */
export async function findIncomingSepayTransaction(pledge: { id: string; checkoutGroupId?: string | null }) {
  const rows = await prisma.bank_transactions.findMany({
    where: pledge.checkoutGroupId
      ? { OR: [{ pledgeId: pledge.id }, { checkoutGroupId: pledge.checkoutGroupId }] }
      : { pledgeId: pledge.id },
    orderBy: { createdAt: "desc" },
    select: { sepayId: true, amount: true, outcome: true },
    take: 5,
  });
  const usable = rows.find((row) => row.sepayId && !row.sepayId.startsWith("anon-"));
  return usable ? { sepayId: usable.sepayId, amount: Number(usable.amount) } : null;
}

export async function refundSepayTransaction(input: {
  transactionId: string;
  pledgeId: string;
  amount: number;
}): Promise<SepayRefundResult> {
  const config = await getSepayRefundConfig();
  if (!config) return { ok: false, code: "not-configured", message: "Chưa bật rail hoàn tiền SePay." };

  let response: Response;
  try {
    response = await fetch(`${SEPAY_API}/transactions/${encodeURIComponent(input.transactionId)}/refund`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiToken}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": sepayRefundKey(input.pledgeId),
      },
      body: JSON.stringify({ refund_amount: Math.round(input.amount) }),
      cache: "no-store",
    });
  } catch (error) {
    return {
      ok: false,
      code: "network",
      message: error instanceof Error ? error.message : "Không gọi được SePay.",
    };
  }

  const payload = (await response.json().catch(() => ({}))) as {
    status?: string;
    data?: { refund_id?: string; status?: string };
    error?: string;
    message?: string;
    errors?: Record<string, string>;
  };

  if (response.ok) {
    return {
      ok: true,
      refundId: String(payload.data?.refund_id || ""),
      status: String(payload.data?.status || payload.status || "pending"),
    };
  }

  const code = String(payload.error || payload.errors?.refund_amount || payload.message || "");
  if (code.includes("unsupported_bank")) {
    return {
      ok: false,
      code: "unsupported-bank",
      message: "SePay chỉ hoàn tiền cho tài khoản VietinBank doanh nghiệp đã được bật refund. Tài khoản nhận hiện tại chưa đủ điều kiện.",
    };
  }
  if (code.includes("not_available")) {
    return {
      ok: false,
      code: "not-available",
      message: "SePay chưa bật chức năng hoàn tiền cho tài khoản nhận. Liên hệ SePay để bật refund.",
    };
  }
  if (response.status === 429 || response.status >= 500) {
    return { ok: false, code: "network", message: `SePay trả ${response.status}. Thử lại sau.` };
  }
  return { ok: false, code: "rejected", message: code || `SePay từ chối lệnh hoàn (${response.status}).` };
}

/** Read back one refund to see whether it succeeded. */
export async function getSepayRefund(bankAccountId: string, refundId: string) {
  const config = await getSepayRefundConfig();
  if (!config) return null;
  try {
    const response = await fetch(`${SEPAY_API}/bank-accounts/${bankAccountId}/refunds/${encodeURIComponent(refundId)}`, {
      headers: { Authorization: `Bearer ${config.apiToken}`, Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { data?: { status?: string; refund_amount?: number } };
    return payload.data || null;
  } catch {
    return null;
  }
}
