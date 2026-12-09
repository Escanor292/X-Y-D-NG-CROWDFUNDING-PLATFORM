/**
 * Pull bank transactions from the SePay account API.
 *
 * The webhook is the primary path, but a missed delivery (server restart, wrong URL, timeout
 * while settling) would leave the money in the account while the order stays PENDING. This
 * reconciliation asks SePay for the latest transfers and feeds them through the same
 * `applyBankCredit` path, which is idempotent because `bank_transactions.sepayId` is unique.
 *
 * Note the two shapes: the webhook posts camelCase (`transferType`, `transferAmount`,
 * `content`), while `userapi/transactions/list` returns snake_case (`amount_in`,
 * `transaction_content`, `reference_number`). The mapping below accepts both.
 */
import { applyBankCredit } from "@/lib/payment/bank-credit";
import { readIntegrationSettings } from "@/lib/integration-settings";

const SEPAY_TRANSACTIONS_URL = "https://my.sepay.vn/userapi/transactions/list";

type SepayApiTransaction = {
  id?: number | string;
  account_number?: string;
  transaction_content?: string;
  amount_in?: number | string;
  amount_out?: number | string;
  transaction_date?: string;
  reference_number?: string | null;
  code?: string | null;
  // Camel-case variants, in case the payload changes shape.
  accountNumber?: string;
  content?: string;
  transferAmount?: number | string;
  transferType?: string;
  referenceCode?: string;
  transactionDate?: string;
};

export type SepayCredit = {
  id?: number | string;
  transferType: "in" | "out";
  transferAmount: number;
  content: string;
  accountNumber?: string;
  referenceCode?: string;
  occurredAt: number;
};

export type SepaySyncResult = {
  configured: boolean;
  scanned: number;
  settled: number;
  ignored: number;
  failed: number;
  message?: string;
};

export async function isSepayApiConfigured() {
  const settings = await readIntegrationSettings();
  return Boolean((settings.sepayApiToken || process.env.SEPAY_API_TOKEN || "").trim());
}

export function mapSepayTransaction(row: SepayApiTransaction): SepayCredit {
  const amountIn = Number(row.amount_in ?? 0);
  const amountOut = Number(row.amount_out ?? 0);
  const fromApi = row.amount_in !== undefined || row.amount_out !== undefined;
  const transferType: "in" | "out" = fromApi
    ? amountIn > 0 && amountOut <= 0
      ? "in"
      : "out"
    : String(row.transferType || "").toLowerCase() === "in"
      ? "in"
      : "out";
  const transferAmount = fromApi ? (transferType === "in" ? amountIn : amountOut) : Number(row.transferAmount ?? 0);
  const date = row.transaction_date || row.transactionDate;
  const parsed = date ? Date.parse(date.replace(" ", "T")) : NaN;

  return {
    id: row.id,
    transferType,
    transferAmount: Number.isFinite(transferAmount) ? transferAmount : 0,
    content: row.transaction_content ?? row.content ?? "",
    accountNumber: row.account_number ?? row.accountNumber,
    referenceCode: row.reference_number ?? row.code ?? row.referenceCode ?? undefined,
    occurredAt: Number.isFinite(parsed) ? parsed : 0,
  };
}

async function fetchTransactions(limit: number): Promise<SepayApiTransaction[]> {
  const settings = await readIntegrationSettings();
  const token = (settings.sepayApiToken || process.env.SEPAY_API_TOKEN || "").trim();
  if (!token) return [];
  const response = await fetch(`${SEPAY_TRANSACTIONS_URL}?limit=${limit}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`SePay API ${response.status}`);
  const payload = (await response.json()) as {
    transactions?: SepayApiTransaction[];
    data?: SepayApiTransaction[];
  };
  return payload.transactions || payload.data || [];
}

export async function syncSepayTransactions(options: { limit?: number; dryRun?: boolean } = {}): Promise<SepaySyncResult> {
  if (!(await isSepayApiConfigured())) {
    return { configured: false, scanned: 0, settled: 0, ignored: 0, failed: 0, message: "SEPAY_API_TOKEN chưa cấu hình" };
  }

  let rows: SepayApiTransaction[];
  try {
    rows = await fetchTransactions(Math.min(Math.max(options.limit ?? 50, 1), 100));
  } catch (error) {
    return {
      configured: true,
      scanned: 0,
      settled: 0,
      ignored: 0,
      failed: 0,
      message: error instanceof Error ? error.message : "SePay API error",
    };
  }

  const credits = rows.map(mapSepayTransaction).sort((a, b) => a.occurredAt - b.occurredAt);

  let settled = 0;
  let ignored = 0;
  let failed = 0;

  for (const credit of credits) {
    if (credit.transferType !== "in") {
      ignored += 1;
      continue;
    }
    if (options.dryRun) {
      ignored += 1;
      continue;
    }
    try {
      const result = await applyBankCredit({
        id: credit.id,
        transferType: credit.transferType,
        transferAmount: credit.transferAmount,
        content: credit.content,
        accountNumber: credit.accountNumber,
        referenceCode: credit.referenceCode,
      });
      if (result.success === false) failed += 1;
      else if ("ignored" in result || "skipped" in result) ignored += 1;
      else settled += 1;
    } catch (error) {
      failed += 1;
      console.error("[SEPAY_SYNC]", error instanceof Error ? error.message : "unknown");
    }
  }

  return { configured: true, scanned: credits.length, settled, ignored, failed };
}
