import "server-only";
import crypto from "node:crypto";
import { executeRaw, queryRaw } from "@/lib/sql/raw";

export const CURRENT_POLICY_VERSION = "2.0-2026-01-01";

export const CONSENT_PURPOSES = [
  "TERMS_PRIVACY",
  "AGE_16_PLUS",
  "MARKETING_EMAIL",
  "EKYC_BIOMETRIC",
  "CHECKOUT_FULFILLMENT",
  "CREATOR_UGC_RIGHTS",
  "BANK_ACCOUNT_SAVE",
  "AI_CROSS_BORDER",
  "ANALYTICS_COOKIE",
] as const;

export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number];

export function isConsentPurpose(value: unknown): value is ConsentPurpose {
  return typeof value === "string" && (CONSENT_PURPOSES as readonly string[]).includes(value);
}

export interface ConsentRecord {
  id: string;
  userId: string | null;
  guestIdentifier: string | null;
  purpose: ConsentPurpose;
  policyVersion: string;
  granted: boolean;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  revokedAt: string | null;
}

let ready: Promise<void> | null = null;

function ensureConsentTable() {
  ready ??= (async () => {
    await executeRaw(`CREATE TABLE IF NOT EXISTS consent_records (
  id NVARCHAR(64) NOT NULL PRIMARY KEY,
  userId NVARCHAR(450) NULL,
  guestIdentifier NVARCHAR(250) NULL,
  purpose NVARCHAR(64) NOT NULL,
  policyVersion NVARCHAR(40) NOT NULL,
  granted BIT NOT NULL DEFAULT 1,
  ipAddress NVARCHAR(120) NULL,
  userAgent NVARCHAR(500) NULL,
  createdAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
  revokedAt DATETIME2 NULL
)`);
    await executeRaw(
      `CREATE INDEX IF NOT EXISTS ix_consent_records_user ON consent_records (userId, purpose, createdAt)`,
    );
  })().catch((error) => {
    ready = null;
    throw error;
  });
  return ready;
}

export function extractRequestMeta(headers: Headers) {
  const ipAddress =
    headers.get("x-forwarded-for")?.split(",")[0]?.trim().slice(0, 120) ||
    headers.get("x-real-ip")?.trim().slice(0, 120) ||
    null;
  const userAgent = headers.get("user-agent")?.trim().slice(0, 500) || null;
  return { ipAddress, userAgent };
}

export async function recordConsent(input: {
  userId?: string | null;
  guestIdentifier?: string | null;
  purpose: ConsentPurpose;
  granted: boolean;
  policyVersion?: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<void> {
  await ensureConsentTable();
  const id = crypto.randomUUID();
  const policyVersion = (input.policyVersion || CURRENT_POLICY_VERSION).slice(0, 40);
  const now = new Date();
  await executeRaw(
    `INSERT INTO consent_records (id, userId, guestIdentifier, purpose, policyVersion, granted, ipAddress, userAgent, createdAt, revokedAt)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    id,
    input.userId || null,
    input.guestIdentifier ? input.guestIdentifier.slice(0, 250) : null,
    input.purpose,
    policyVersion,
    input.granted ? 1 : 0,
    input.ipAddress || null,
    input.userAgent || null,
    now,
    input.granted ? null : now,
  );
}

export async function recordConsentBatch(
  entries: Array<{
    userId?: string | null;
    guestIdentifier?: string | null;
    purpose: ConsentPurpose;
    granted: boolean;
    policyVersion?: string;
    ipAddress?: string | null;
    userAgent?: string | null;
  }>,
): Promise<void> {
  for (const entry of entries) {
    await recordConsent(entry);
  }
}

export async function listUserConsents(userId: string): Promise<ConsentRecord[]> {
  if (!userId) return [];
  await ensureConsentTable();
  const rows = await queryRaw<
    Array<{
      id: string;
      userId: string | null;
      guestIdentifier: string | null;
      purpose: string;
      policyVersion: string;
      granted: boolean | number;
      ipAddress: string | null;
      userAgent: string | null;
      createdAt: Date | string;
      revokedAt: Date | string | null;
    }>
  >(
    `SELECT id, userId, guestIdentifier, purpose, policyVersion, granted, ipAddress, userAgent, createdAt, revokedAt
     FROM consent_records
     WHERE userId = $1
     ORDER BY createdAt DESC`,
    userId,
  );
  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    guestIdentifier: row.guestIdentifier,
    purpose: row.purpose as ConsentPurpose,
    policyVersion: row.policyVersion,
    granted: Boolean(row.granted),
    ipAddress: row.ipAddress,
    userAgent: row.userAgent,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
    revokedAt: row.revokedAt ? (row.revokedAt instanceof Date ? row.revokedAt.toISOString() : String(row.revokedAt)) : null,
  }));
}

export async function getLatestUserConsentMap(userId: string): Promise<Record<string, ConsentRecord>> {
  const all = await listUserConsents(userId);
  const map: Record<string, ConsentRecord> = {};
  for (const row of all) {
    if (!map[row.purpose]) map[row.purpose] = row;
  }
  return map;
}
