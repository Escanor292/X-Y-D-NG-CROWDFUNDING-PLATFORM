import crypto from "node:crypto";

const PREFIX = "enc:v1:";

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
  return typeof value === "string" && value.startsWith(PREFIX);
}

/**
 * Encrypts a sensitive string using AES-256-GCM.
 * Empty values pass through unchanged. Already-encrypted values are not double-encrypted.
 */
export function encryptField(plain: string, purpose = "pii"): string {
  if (!plain) return "";
  if (isEncryptedField(plain)) return plain;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", deriveKey(purpose), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return (
    PREFIX +
    [
      iv.toString("base64"),
      cipher.getAuthTag().toString("base64"),
      encrypted.toString("base64"),
    ].join(":")
  );
}

/**
 * Decrypts a field encrypted by `encryptField`.
 * Legacy plaintext values (without `enc:v1:` prefix) are returned as-is for backward compatibility.
 */
export function decryptField(stored: string, purpose = "pii"): string {
  if (!stored) return "";
  if (!isEncryptedField(stored)) return stored;
  const parts = stored.slice(PREFIX.length).split(":");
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
