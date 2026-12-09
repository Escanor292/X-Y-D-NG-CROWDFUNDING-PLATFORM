import crypto from "node:crypto";

const RANDOM_PREFIX = "enc:v1:";
const DETERMINISTIC_PREFIX = "enc:d1:";

function deriveKey(purpose: string): Buffer {
  const secret =
    process.env.APP_ENCRYPTION_KEY ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    (process.env.NODE_ENV === "production" ? "" : "tutefund-dev-only-key");

  if (!secret) {
    throw new Error("Missing APP_ENCRYPTION_KEY or NEXTAUTH_SECRET in production.");
  }

  return crypto.createHash("sha256").update(`tutefund:${purpose}:${secret}`).digest();
}

export function isEncryptedField(value: string | null | undefined): boolean {
  return (
    typeof value === "string" &&
    (value.startsWith(RANDOM_PREFIX) || value.startsWith(DETERMINISTIC_PREFIX))
  );
}

/**
 * Encrypts a sensitive string using AES-256-GCM with a random 96-bit IV.
 */
export function encryptField(plain: string, purpose = "pii"): string {
  if (!plain) return "";
  if (isEncryptedField(plain)) return plain;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", deriveKey(purpose), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return (
    RANDOM_PREFIX +
    [
      iv.toString("base64"),
      cipher.getAuthTag().toString("base64"),
      encrypted.toString("base64"),
    ].join(":")
  );
}

/**
 * Deterministic AES-256-GCM encryption for unique-indexed PII (e.g. `kyc_info.idCardNumber`),
 * preserving exact-match uniqueness checks without storing plaintext.
 */
export function encryptDeterministicField(plain: string, purpose = "pii"): string {
  if (!plain) return "";
  if (isEncryptedField(plain)) return plain;
  const key = deriveKey(purpose);
  const iv = crypto.createHmac("sha256", key).update(plain).digest().subarray(0, 12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return (
    DETERMINISTIC_PREFIX +
    [
      iv.toString("base64"),
      cipher.getAuthTag().toString("base64"),
      encrypted.toString("base64"),
    ].join(":")
  );
}

/**
 * Decrypts fields encrypted by `encryptField` or `encryptDeterministicField`.
 * Legacy plaintext values pass through unchanged for backward compatibility.
 */
export function decryptField(stored: string, purpose = "pii"): string {
  if (!stored) return "";
  const prefix = stored.startsWith(RANDOM_PREFIX)
    ? RANDOM_PREFIX
    : stored.startsWith(DETERMINISTIC_PREFIX)
      ? DETERMINISTIC_PREFIX
      : "";
  if (!prefix) return stored;
  const parts = stored.slice(prefix.length).split(":");
  if (parts.length !== 3) return "";
  try {
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      deriveKey(purpose),
      Buffer.from(parts[0], "base64"),
    );
    decipher.setAuthTag(Buffer.from(parts[1], "base64"));
    return Buffer.concat([
      decipher.update(Buffer.from(parts[2], "base64")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return "";
  }
}
