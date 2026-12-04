import { executeRaw, queryRaw } from "@/lib/sql/raw";

/**
 * Where a refund should land when no automatic rail is available.
 *
 * SePay refunds money back to the account that paid, so it needs no bank details. The manual
 * rail does: an admin transfers by hand, and the only way to know where is to ask the backer.
 * The three columns are added on first use, the same way refund evidence is, so an existing
 * database keeps working without a migration step.
 */
export interface RefundAccount {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

const MAX = { bankName: 120, accountNumber: 64, accountHolder: 120 };

let ready: Promise<void> | null = null;

function ensureColumns() {
  ready ??= (async () => {
    await executeRaw(`ALTER TABLE pledges ADD COLUMN IF NOT EXISTS "refundBankName" NVARCHAR(120)`);
    await executeRaw(`ALTER TABLE pledges ADD COLUMN IF NOT EXISTS "refundAccountNumber" NVARCHAR(64)`);
    await executeRaw(`ALTER TABLE pledges ADD COLUMN IF NOT EXISTS "refundAccountHolder" NVARCHAR(120)`);
    await executeRaw(`ALTER TABLE pledges ADD COLUMN IF NOT EXISTS "refundTransferRef" NVARCHAR(64)`);
    await executeRaw(`ALTER TABLE pledges ADD COLUMN IF NOT EXISTS "refundEvidence" NVARCHAR(MAX)`);
    await executeRaw(`ALTER TABLE pledges ADD COLUMN IF NOT EXISTS "refundIncludeTip" BIT NOT NULL DEFAULT 0`);
  })();
  return ready;
}

/** Make sure every column the manual refund queue reads exists on an older database. */
export function ensureRefundColumns() {
  return ensureColumns();
}

function text(value: unknown, max: number) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

/** All three fields or nothing: a half-filled account cannot receive a transfer. */
export function cleanRefundAccount(input: unknown): RefundAccount | null {
  if (!input || typeof input !== "object") return null;
  const row = input as Record<string, unknown>;
  const bankName = text(row.bankName, MAX.bankName);
  const accountHolder = text(row.accountHolder, MAX.accountHolder);
  const accountNumber = String(row.accountNumber ?? "").replace(/[^0-9]/g, "").slice(0, MAX.accountNumber);
  if (bankName.length < 2 || accountHolder.length < 2 || accountNumber.length < 6) return null;
  return { bankName, accountNumber, accountHolder };
}

export async function saveRefundAccount(pledgeId: string, account: RefundAccount) {
  await ensureColumns();
  await executeRaw(
    `UPDATE pledges SET "refundBankName" = $1, "refundAccountNumber" = $2, "refundAccountHolder" = $3 WHERE id = $4`,
    account.bankName,
    account.accountNumber,
    account.accountHolder,
    pledgeId,
  );
}

/** Remember whether the backer asked for the tip back when they filed the request. */
export async function saveRefundTipChoice(pledgeId: string, includeTip: boolean) {
  await ensureColumns();
  await executeRaw(`UPDATE pledges SET "refundIncludeTip" = $1 WHERE id = $2`, includeTip ? 1 : 0, pledgeId);
}

export async function loadRefundTipChoice(pledgeId: string): Promise<boolean> {
  try {
    await ensureColumns();
    const rows = await queryRaw<Array<{ refundIncludeTip: boolean | number | null }>>(
      `SELECT "refundIncludeTip" FROM pledges WHERE id = $1`,
      pledgeId,
    );
    return Boolean(rows[0]?.refundIncludeTip);
  } catch {
    return false;
  }
}

export async function loadRefundAccount(pledgeId: string): Promise<RefundAccount | null> {
  try {
    await ensureColumns();
    const rows = await queryRaw<
      Array<{ refundBankName: string | null; refundAccountNumber: string | null; refundAccountHolder: string | null }>
    >(
      `SELECT "refundBankName", "refundAccountNumber", "refundAccountHolder" FROM pledges WHERE id = $1`,
      pledgeId,
    );
    const row = rows[0];
    if (!row) return null;
    return cleanRefundAccount({
      bankName: row.refundBankName,
      accountNumber: row.refundAccountNumber,
      accountHolder: row.refundAccountHolder,
    });
  } catch {
    return null;
  }
}
