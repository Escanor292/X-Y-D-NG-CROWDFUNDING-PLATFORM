import "server-only";
import { executeRaw, queryRaw } from "@/lib/sql/raw";
import { cleanRefundAccount, type RefundAccount } from "@/lib/payment/refund-account";

/**
 * Payment accounts a user saves once and reuses later: bank accounts and e-wallets.
 *
 * A bank account is the destination for refunds and creator withdrawals. A wallet is kept for
 * the same purpose, but no automatic rail reaches a wallet: the finance team transfers by hand.
 * The table is created on first use, the same way the refund columns are, so an existing
 * database keeps working without a migration step.
 */
export type SavedAccountKind = "BANK" | "WALLET";

export interface SavedAccount extends RefundAccount {
  id: string;
  label: string;
  isDefault: boolean;
  kind: SavedAccountKind;
}

const MAX_LABEL = 120;
let ready: Promise<void> | null = null;

function ensureTable() {
  ready ??= (async () => {
    await executeRaw(`CREATE TABLE IF NOT EXISTS saved_payment_accounts (
  id NVARCHAR(64) NOT NULL PRIMARY KEY,
  userId NVARCHAR(450) NOT NULL,
  label NVARCHAR(120) NOT NULL,
  bankName NVARCHAR(120) NOT NULL,
  accountNumber NVARCHAR(64) NOT NULL,
  accountHolder NVARCHAR(120) NOT NULL,
  isDefault BIT NOT NULL DEFAULT 0,
  kind NVARCHAR(16) NOT NULL DEFAULT 'BANK',
  createdAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
)`);
    // A database created before wallets were allowed has no kind column yet.
    await executeRaw(`ALTER TABLE saved_payment_accounts ADD COLUMN IF NOT EXISTS kind NVARCHAR(16)`);
    await executeRaw(
      `CREATE INDEX IF NOT EXISTS ix_saved_payment_accounts_user ON saved_payment_accounts (userId)`,
    );
  })().catch((error) => {
    // A failed first attempt must not poison every later call.
    ready = null;
    throw error;
  });
  return ready;
}

export function cleanLabel(value: unknown, fallback: string) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_LABEL);
  return text || fallback;
}

/** A short name the user recognises in a list, e.g. "Vietcombank • 0123". */
function defaultLabel(account: RefundAccount) {
  return `${account.bankName} • ${account.accountNumber.slice(-4)}`;
}

/** The longest account number a Vietnamese bank issues. */
const MAX_DIGITS = 20;

/**
 * Check one account before it goes into the address book.
 *
 * A user may keep as many accounts as they need. Each one must be usable for a transfer:
 * a real bank name, a digit-only number of a sane length, and a holder that is a name.
 */
export function checkSavedAccount(input: SaveAccountInput): { account: RefundAccount | null; error: string } {
  const account = cleanRefundAccount(input);
  if (!account) {
    return {
      account: null,
      error: "Choose a bank, then enter the account number (at least 6 digits) and the account holder.",
    };
  }
  if (account.accountNumber.length > MAX_DIGITS) {
    return { account: null, error: `The account number must have ${MAX_DIGITS} digits or fewer.` };
  }
  if (!/[a-zA-Z\u00C0-\u024F]/.test(account.bankName)) {
    return { account: null, error: "Enter the bank name in letters, for example Vietcombank." };
  }
  if (!/[a-zA-Z\u00C0-\u024F]/.test(account.accountHolder)) {
    return { account: null, error: "The account holder must be a name, for example NGUYEN VAN A." };
  }
  return { account, error: "" };
}

export async function listSavedAccounts(userId: string): Promise<SavedAccount[]> {
  try {
    await ensureTable();
    const rows = await queryRaw<
      Array<{
        id: string;
        label: string;
        bankName: string;
        accountNumber: string;
        accountHolder: string;
        isDefault: boolean | number;
        kind: string | null;
        createdAt: Date | string;
      }>
    >(
      `SELECT id, label, bankName, accountNumber, accountHolder, isDefault, kind, createdAt
       FROM saved_payment_accounts WHERE userId = $1 ORDER BY isDefault DESC, createdAt DESC`,
      userId,
    );
    return rows.map((row) => ({
      id: row.id,
      label: cleanLabel(row.label, defaultLabel(row)),
      bankName: row.bankName,
      accountNumber: row.accountNumber,
      accountHolder: row.accountHolder,
      isDefault: Boolean(row.isDefault),
      kind: row.kind === "WALLET" ? "WALLET" : "BANK",
    }));
  } catch {
    return [];
  }
}

/** The account to pre-fill: the one marked default, else the most recent one. */
export async function defaultSavedAccount(userId: string): Promise<SavedAccount | null> {
  const rows = await listSavedAccounts(userId);
  return rows[0] ?? null;
}

export interface SaveAccountInput {
  id?: string;
  label?: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  isDefault?: boolean;
  kind?: SavedAccountKind;
}

/**
 * Add or update an account. The same bank and account number is updated in place, so a user
 * cannot end up with five copies of one account.
 */
export async function saveAccount(userId: string, input: SaveAccountInput): Promise<SavedAccount | null> {
  const { account } = checkSavedAccount(input);
  if (!account) return null;
  await ensureTable();

  const existing = await queryRaw<Array<{ id: string; isDefault: boolean | number }>>(
    `SELECT id, isDefault FROM saved_payment_accounts
     WHERE userId = $1 AND accountNumber = $2 AND bankName = $3`,
    userId,
    account.accountNumber,
    account.bankName,
  );
  const count = await queryRaw<Array<{ total: number }>>(
    `SELECT COUNT(*) AS total FROM saved_payment_accounts WHERE userId = $1`,
    userId,
  );
  const first = Number(count[0]?.total || 0) === 0;
  const wantedDefault = input.isDefault === true || first;
  const id = existing[0]?.id || input.id || crypto.randomUUID();
  const label = cleanLabel(input.label, defaultLabel(account));

  const kind: SavedAccountKind = input.kind === "WALLET" ? "WALLET" : "BANK";

  if (existing.length > 0) {
    await executeRaw(
      `UPDATE saved_payment_accounts
       SET label = $1, accountHolder = $2, isDefault = $3, kind = $4 WHERE id = $5 AND userId = $6`,
      label,
      account.accountHolder,
      wantedDefault || Boolean(existing[0].isDefault) ? 1 : 0,
      kind,
      id,
      userId,
    );
  } else {
    await executeRaw(
      `INSERT INTO saved_payment_accounts (id, userId, label, bankName, accountNumber, accountHolder, isDefault, kind)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      id,
      userId,
      label,
      account.bankName,
      account.accountNumber,
      account.accountHolder,
      wantedDefault ? 1 : 0,
      kind,
    );
  }

  if (wantedDefault) await setDefaultAccount(userId, id);
  return (await listSavedAccounts(userId)).find((row) => row.id === id) ?? null;
}

/** Exactly one default account per user: clear the others first. */
export async function setDefaultAccount(userId: string, id: string) {
  await ensureTable();
  await executeRaw(`UPDATE saved_payment_accounts SET isDefault = 0 WHERE userId = $1`, userId);
  await executeRaw(
    `UPDATE saved_payment_accounts SET isDefault = 1 WHERE userId = $1 AND id = $2`,
    userId,
    id,
  );
}

export async function deleteSavedAccount(userId: string, id: string) {
  await ensureTable();
  await executeRaw(`DELETE FROM saved_payment_accounts WHERE userId = $1 AND id = $2`, userId, id);
}
