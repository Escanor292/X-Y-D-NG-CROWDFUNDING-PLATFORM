import "server-only";
import { executeRaw, queryRaw } from "@/lib/sql/raw";
import { cleanRefundAccount, type RefundAccount } from "@/lib/payment/refund-account";
import { decryptField, encryptField } from "@/lib/compliance/field-crypto";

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
  accountNumber NVARCHAR(250) NOT NULL,
  accountHolder NVARCHAR(120) NOT NULL,
  isDefault BIT NOT NULL DEFAULT 0,
  kind NVARCHAR(16) NOT NULL DEFAULT 'BANK',
  createdAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
)`);
    // A database created before wallets were allowed has no kind column yet.
    await executeRaw(`ALTER TABLE saved_payment_accounts ADD COLUMN IF NOT EXISTS kind NVARCHAR(16)`);
    try {
      await executeRaw(`ALTER TABLE saved_payment_accounts ALTER COLUMN accountNumber NVARCHAR(250) NOT NULL`);
    } catch {
      // Ignore if column already widened or provider syntax differs
    }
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
    return rows.map((row) => {
      const plainAccountNumber = decryptField(row.accountNumber, "saved-accounts");
      return {
        id: row.id,
        label: cleanLabel(row.label, defaultLabel({ ...row, accountNumber: plainAccountNumber })),
        bankName: row.bankName,
        accountNumber: plainAccountNumber,
        accountHolder: row.accountHolder,
        isDefault: Boolean(row.isDefault),
        kind: row.kind === "WALLET" ? "WALLET" : "BANK",
      };
    });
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

  const currentList = await listSavedAccounts(userId);
  const existingRow = currentList.find(
    (item) => item.bankName === account.bankName && item.accountNumber === account.accountNumber,
  );
  const first = currentList.length === 0;
  const wantedDefault = input.isDefault === true || first;
  const id = existingRow?.id || input.id || crypto.randomUUID();
  const label = cleanLabel(input.label, defaultLabel(account));
  const encryptedNumber = encryptField(account.accountNumber, "saved-accounts");

  const kind: SavedAccountKind = input.kind === "WALLET" ? "WALLET" : "BANK";

  if (existingRow) {
    await executeRaw(
      `UPDATE saved_payment_accounts
       SET label = $1, accountNumber = $2, accountHolder = $3, isDefault = $4, kind = $5 WHERE id = $6 AND userId = $7`,
      label,
      encryptedNumber,
      account.accountHolder,
      wantedDefault || existingRow.isDefault ? 1 : 0,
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
      encryptedNumber,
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
