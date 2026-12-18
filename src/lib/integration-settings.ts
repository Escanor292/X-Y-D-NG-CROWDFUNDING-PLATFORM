import { getPlatformSetting, setPlatformSetting } from "@/lib/platform-settings";
import { decryptField, encryptField } from "@/lib/compliance/field-crypto";

const SECRET_KEYS = [
  "cloudinaryApiSecret",
  "resendApiKey",
  "gmailSmtpAppPassword",
  "shopeeWebhookSecret",
  "cronSecret",
  "assistantTelemetryReadKey",
  "fptEkycApiKey",
  "vnptEkycClientSecret",
  "vneidApiKey",
  "sepayWebhookApiKey",
  "sepayApiToken",
] as const;

function decryptSecrets(obj: Partial<IntegrationSettings>): Partial<IntegrationSettings> {
  const copy = { ...obj };
  for (const key of SECRET_KEYS) {
    if (typeof copy[key] === "string" && copy[key]) {
      copy[key] = decryptField(copy[key] as string, "integration-settings");
    }
  }
  return copy;
}

function encryptSecrets(obj: IntegrationSettings): IntegrationSettings {
  const copy = { ...obj };
  for (const key of SECRET_KEYS) {
    if (copy[key]) {
      copy[key] = encryptField(copy[key], "integration-settings");
    }
  }
  return copy;
}

export const INTEGRATION_SETTINGS_KEY = "integration_settings";
export const DEFAULT_PLATFORM_LEGAL_NAME = "Tử Tế Fund Platform Limited Liability Company";

export type IntegrationSettings = {
  // Cloudinary
  cloudinaryCloudName: string;
  cloudinaryApiKey: string;
  cloudinaryApiSecret: string;
  // Email (Resend)
  resendApiKey: string;
  resendFromEmail: string;
  emailFrom: string;
  securityAlertEmail: string;
  // Email (Gmail SMTP - tạm thời)
  gmailSmtpUser: string;
  gmailSmtpAppPassword: string;
  // Escrow bank account
  escrowBankName: string;
  escrowBankBin: string;
  escrowAccountNumber: string;
  escrowAccountHolder: string;
  escrowBankBranch: string;
  // Platform legal / invoice
  platformLegalName: string;
  platformLegalAddress: string;
  platformTaxCode: string;
  platformPhone: string;
  platformInvoiceSymbol: string;
  // Webhooks / secrets
  shopeeWebhookSecret: string;
  cronSecret: string;
  // Feature flags
  cartGroupSettleLegacy: boolean;
  // AI backend
  aiBsPublicUrl: string;
  assistantTelemetryReadKey: string;
  // eKYC
  ekycProvider: string;
  ekycPassScore: number;
  ekycReviewScore: number;
  ekycAutoVerify: boolean;
  fptEkycBaseUrl: string;
  fptEkycApiKey: string;
  vnptEkycBaseUrl: string;
  vnptEkycClientId: string;
  vnptEkycClientSecret: string;
  vneidApiBaseUrl: string;
  vneidApiKey: string;
  // SePay
  sepayWebhookApiKey: string;
  sepayApiToken: string;
  sepayBankAccountId: string;
  sepayRefundEnabled: boolean;
};

const DEFAULTS: IntegrationSettings = {
  cloudinaryCloudName: "",
  cloudinaryApiKey: "",
  cloudinaryApiSecret: "",
  resendApiKey: "",
  resendFromEmail: "",
  emailFrom: "",
  securityAlertEmail: "",
  gmailSmtpUser: "",
  gmailSmtpAppPassword: "",
  escrowBankName: "Vietcombank",
  escrowBankBin: "970436",
  escrowAccountNumber: "0123456789",
  escrowAccountHolder: "CONG TY TUTE FUND",
  escrowBankBranch: "",
  platformLegalName: DEFAULT_PLATFORM_LEGAL_NAME,
  platformLegalAddress: "Vietnam",
  platformTaxCode: "",
  platformPhone: "hello@fund.fitlhu.com",
  platformInvoiceSymbol: "1C26TTF",
  shopeeWebhookSecret: "",
  cronSecret: "",
  cartGroupSettleLegacy: false,
  aiBsPublicUrl: "https://ai-bs.vercel.app",
  assistantTelemetryReadKey: "",
  ekycProvider: "",
  ekycPassScore: 80,
  ekycReviewScore: 60,
  ekycAutoVerify: true,
  fptEkycBaseUrl: "",
  fptEkycApiKey: "",
  vnptEkycBaseUrl: "",
  vnptEkycClientId: "",
  vnptEkycClientSecret: "",
  vneidApiBaseUrl: "",
  vneidApiKey: "",
  sepayWebhookApiKey: "",
  sepayApiToken: "",
  sepayBankAccountId: "",
  sepayRefundEnabled: false,
};

function envFallback(): Partial<IntegrationSettings> {
  return {
    cloudinaryCloudName: (process.env.CLOUDINARY_CLOUD_NAME || "").trim(),
    cloudinaryApiKey: (process.env.CLOUDINARY_API_KEY || "").trim(),
    cloudinaryApiSecret: (process.env.CLOUDINARY_API_SECRET || "").trim(),
    resendApiKey: (process.env.RESEND_API_KEY || "").trim(),
    resendFromEmail: (process.env.RESEND_FROM_EMAIL || "").trim(),
    emailFrom: (process.env.EMAIL_FROM || "").trim(),
    securityAlertEmail: (process.env.SECURITY_ALERT_EMAIL || "").trim(),
    gmailSmtpUser: (process.env.GMAIL_SMTP_USER || "").trim(),
    gmailSmtpAppPassword: (process.env.GMAIL_SMTP_APP_PASSWORD || "").trim(),
    escrowBankName: (process.env.ESCROW_BANK_NAME || "").trim(),
    escrowBankBin: (process.env.ESCROW_BANK_BIN || "").trim(),
    escrowAccountNumber: (process.env.ESCROW_ACCOUNT_NUMBER || "").trim(),
    escrowAccountHolder: (process.env.ESCROW_ACCOUNT_HOLDER || "").trim(),
    escrowBankBranch: (process.env.ESCROW_BANK_BRANCH || "").trim(),
    platformLegalName: (process.env.PLATFORM_LEGAL_NAME || "").trim(),
    platformLegalAddress: (process.env.PLATFORM_LEGAL_ADDRESS || "").trim(),
    platformTaxCode: (process.env.PLATFORM_TAX_CODE || "").trim(),
    platformPhone: (process.env.PLATFORM_PHONE || "").trim(),
    platformInvoiceSymbol: (process.env.PLATFORM_INVOICE_SYMBOL || "").trim(),
    shopeeWebhookSecret: (process.env.SHOPEE_WEBHOOK_SECRET || "").trim(),
    cronSecret: (process.env.CRON_SECRET || "").trim(),
    cartGroupSettleLegacy: process.env.CART_GROUP_SETTLE_LEGACY === "1",
    aiBsPublicUrl: (process.env.AI_BS_PUBLIC_URL || "").trim(),
    assistantTelemetryReadKey: (process.env.ASSISTANT_TELEMETRY_READ_KEY || "").trim(),
    ekycProvider: (process.env.EKYC_PROVIDER || "").trim(),
    ekycPassScore: Number(process.env.EKYC_PASS_SCORE || 80),
    ekycReviewScore: Number(process.env.EKYC_REVIEW_SCORE || 60),
    ekycAutoVerify:
      process.env.EKYC_AUTO_VERIFY == null || process.env.EKYC_AUTO_VERIFY === ""
        ? true
        : process.env.EKYC_AUTO_VERIFY === "1" || process.env.EKYC_AUTO_VERIFY === "true",
    fptEkycBaseUrl: (process.env.FPT_EKYC_BASE_URL || "").trim(),
    fptEkycApiKey: (process.env.FPT_EKYC_API_KEY || "").trim(),
    vnptEkycBaseUrl: (process.env.VNPT_EKYC_BASE_URL || "").trim(),
    vnptEkycClientId: (process.env.VNPT_EKYC_CLIENT_ID || "").trim(),
    vnptEkycClientSecret: (process.env.VNPT_EKYC_CLIENT_SECRET || "").trim(),
    vneidApiBaseUrl: (process.env.VNEID_API_BASE_URL || "").trim(),
    vneidApiKey: (process.env.VNEID_API_KEY || "").trim(),
    sepayWebhookApiKey: (process.env.SEPAY_WEBHOOK_API_KEY || "").trim(),
    sepayApiToken: (process.env.SEPAY_API_TOKEN || "").trim(),
    sepayBankAccountId: (process.env.SEPAY_BANK_ACCOUNT_ID || "").trim(),
    sepayRefundEnabled: process.env.SEPAY_REFUND_ENABLED === "1" || process.env.SEPAY_REFUND_ENABLED === "true",
  };
}

function toInt(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

export function normalizeIntegrationSettings(input: Partial<IntegrationSettings> | null | undefined): IntegrationSettings {
  const raw = input || {};
  const env = envFallback();
  const str = (v: unknown, fallback: string, max = 500) => {
    const s = typeof v === "string" ? v.trim() : "";
    return (s || fallback).slice(0, max);
  };
  return {
    cloudinaryCloudName: str(raw.cloudinaryCloudName, env.cloudinaryCloudName || DEFAULTS.cloudinaryCloudName, 120),
    cloudinaryApiKey: str(raw.cloudinaryApiKey, env.cloudinaryApiKey || DEFAULTS.cloudinaryApiKey, 120),
    cloudinaryApiSecret: str(raw.cloudinaryApiSecret, env.cloudinaryApiSecret || DEFAULTS.cloudinaryApiSecret, 240),
    resendApiKey: str(raw.resendApiKey, env.resendApiKey || DEFAULTS.resendApiKey, 240),
    resendFromEmail: str(raw.resendFromEmail, env.resendFromEmail || DEFAULTS.resendFromEmail, 240),
    emailFrom: str(raw.emailFrom, env.emailFrom || DEFAULTS.emailFrom, 240),
    securityAlertEmail: str(raw.securityAlertEmail, env.securityAlertEmail || DEFAULTS.securityAlertEmail, 240),
    gmailSmtpUser: str(raw.gmailSmtpUser, env.gmailSmtpUser || DEFAULTS.gmailSmtpUser, 240),
    gmailSmtpAppPassword: str(raw.gmailSmtpAppPassword, env.gmailSmtpAppPassword || DEFAULTS.gmailSmtpAppPassword, 240),
    escrowBankName: str(raw.escrowBankName, env.escrowBankName || DEFAULTS.escrowBankName, 120),
    escrowBankBin: str(raw.escrowBankBin, env.escrowBankBin || DEFAULTS.escrowBankBin, 20),
    escrowAccountNumber: str(raw.escrowAccountNumber, env.escrowAccountNumber || DEFAULTS.escrowAccountNumber, 40),
    escrowAccountHolder: str(raw.escrowAccountHolder, env.escrowAccountHolder || DEFAULTS.escrowAccountHolder, 120),
    escrowBankBranch: str(raw.escrowBankBranch, env.escrowBankBranch || DEFAULTS.escrowBankBranch, 120),
    platformLegalName: str(raw.platformLegalName, env.platformLegalName || DEFAULTS.platformLegalName, 240),
    platformLegalAddress: str(raw.platformLegalAddress, env.platformLegalAddress || DEFAULTS.platformLegalAddress, 500),
    platformTaxCode: str(raw.platformTaxCode, env.platformTaxCode || DEFAULTS.platformTaxCode, 40),
    platformPhone: str(raw.platformPhone, env.platformPhone || DEFAULTS.platformPhone, 40),
    platformInvoiceSymbol: str(raw.platformInvoiceSymbol, env.platformInvoiceSymbol || DEFAULTS.platformInvoiceSymbol, 40),
    shopeeWebhookSecret: str(raw.shopeeWebhookSecret, env.shopeeWebhookSecret || DEFAULTS.shopeeWebhookSecret, 240),
    cronSecret: str(raw.cronSecret, env.cronSecret || DEFAULTS.cronSecret, 240),
    cartGroupSettleLegacy: typeof raw.cartGroupSettleLegacy === "boolean" ? raw.cartGroupSettleLegacy : (env.cartGroupSettleLegacy ?? false),
    aiBsPublicUrl: str(raw.aiBsPublicUrl, env.aiBsPublicUrl || DEFAULTS.aiBsPublicUrl, 240),
    assistantTelemetryReadKey: str(raw.assistantTelemetryReadKey, env.assistantTelemetryReadKey || DEFAULTS.assistantTelemetryReadKey, 240),
    ekycProvider: str(raw.ekycProvider, env.ekycProvider || DEFAULTS.ekycProvider, 40),
    ekycPassScore: toInt(raw.ekycPassScore, env.ekycPassScore || DEFAULTS.ekycPassScore, 1, 100),
    ekycReviewScore: toInt(raw.ekycReviewScore, env.ekycReviewScore || DEFAULTS.ekycReviewScore, 0, 100),
    ekycAutoVerify: typeof raw.ekycAutoVerify === "boolean" ? raw.ekycAutoVerify : (env.ekycAutoVerify ?? false),
    fptEkycBaseUrl: str(raw.fptEkycBaseUrl, env.fptEkycBaseUrl || DEFAULTS.fptEkycBaseUrl, 240),
    fptEkycApiKey: str(raw.fptEkycApiKey, env.fptEkycApiKey || DEFAULTS.fptEkycApiKey, 240),
    vnptEkycBaseUrl: str(raw.vnptEkycBaseUrl, env.vnptEkycBaseUrl || DEFAULTS.vnptEkycBaseUrl, 240),
    vnptEkycClientId: str(raw.vnptEkycClientId, env.vnptEkycClientId || DEFAULTS.vnptEkycClientId, 240),
    vnptEkycClientSecret: str(raw.vnptEkycClientSecret, env.vnptEkycClientSecret || DEFAULTS.vnptEkycClientSecret, 240),
    vneidApiBaseUrl: str(raw.vneidApiBaseUrl, env.vneidApiBaseUrl || DEFAULTS.vneidApiBaseUrl, 240),
    vneidApiKey: str(raw.vneidApiKey, env.vneidApiKey || DEFAULTS.vneidApiKey, 240),
    sepayWebhookApiKey: str(raw.sepayWebhookApiKey, env.sepayWebhookApiKey || DEFAULTS.sepayWebhookApiKey, 240),
    sepayApiToken: str(raw.sepayApiToken, env.sepayApiToken || DEFAULTS.sepayApiToken, 240),
    sepayBankAccountId: str(raw.sepayBankAccountId, env.sepayBankAccountId || DEFAULTS.sepayBankAccountId, 120),
    sepayRefundEnabled: typeof raw.sepayRefundEnabled === "boolean" ? raw.sepayRefundEnabled : (env.sepayRefundEnabled ?? false),
  };
}

export async function readIntegrationSettings(): Promise<IntegrationSettings> {
  const raw = await getPlatformSetting(INTEGRATION_SETTINGS_KEY);
  if (!raw) return normalizeIntegrationSettings(null);
  try {
    return normalizeIntegrationSettings(decryptSecrets(JSON.parse(raw) as Partial<IntegrationSettings>));
  } catch {
    return normalizeIntegrationSettings(null);
  }
}

export async function saveIntegrationSettings(input: Partial<IntegrationSettings>): Promise<IntegrationSettings> {
  const next = normalizeIntegrationSettings(input);
  await setPlatformSetting(INTEGRATION_SETTINGS_KEY, JSON.stringify(encryptSecrets(next)));
  return next;
}

export function resolvePlatformLegalName(
  settings: Pick<IntegrationSettings, "platformLegalName">,
  brandName: string,
  suffix = "Platform Limited Liability Company",
): string {
  const configured = (settings.platformLegalName || "").trim();
  if (configured && configured !== DEFAULT_PLATFORM_LEGAL_NAME) {
    return configured;
  }
  const safeBrand = brandName.trim() || "Tử Tế Fund";
  return suffix ? `${safeBrand} ${suffix}`.trim() : safeBrand;
}

// Convenience: mask secret
export function maskSecret(value: string): string {
  const v = String(value || "");
  if (!v) return "";
  if (v.length <= 8) return "••••";
  return `${v.slice(0, 4)}••••${v.slice(-4)}`;
}
