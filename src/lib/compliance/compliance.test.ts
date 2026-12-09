import {
  decryptField,
  encryptDeterministicField,
  encryptField,
  isEncryptedField,
} from "@/lib/compliance/field-crypto";
import { redactPiiForAi } from "@/lib/compliance/pii-redact";

describe("compliance field-crypto", () => {
  it("encrypts and decrypts sensitive strings with AES-256-GCM", () => {
    const plain = "079095001234";
    const encrypted = encryptField(plain, "kyc");
    expect(encrypted).not.toBe(plain);
    expect(isEncryptedField(encrypted)).toBe(true);
    expect(decryptField(encrypted, "kyc")).toBe(plain);
  });

  it("supports deterministic AES-256-GCM for unique-indexed KYC ID numbers", () => {
    const a = encryptDeterministicField("079095001234", "kyc-id");
    const b = encryptDeterministicField("079095001234", "kyc-id");
    expect(a).toBe(b);
    expect(a).not.toBe("079095001234");
    expect(decryptField(a, "kyc-id")).toBe("079095001234");
  });

  it("does not double-encrypt and preserves legacy plaintext on decrypt", () => {
    const encrypted = encryptField("secret-token", "integration-settings");
    expect(encryptField(encrypted, "integration-settings")).toBe(encrypted);
    expect(decryptField("legacy-plaintext-value", "integration-settings")).toBe("legacy-plaintext-value");
  });
});

describe("compliance pii-redact for AI", () => {
  it("redacts emails, Vietnamese phone numbers, and 12-digit CCCD", () => {
    const raw = "Liên hệ nguyen.a@gmail.com hoặc 0912345678, CCCD 079201012345, STK: 123456789012";
    const clean = redactPiiForAi(raw);
    expect(clean).not.toContain("nguyen.a@gmail.com");
    expect(clean).not.toContain("0912345678");
    expect(clean).not.toContain("079201012345");
    expect(clean).not.toContain("123456789012");
  });
});
