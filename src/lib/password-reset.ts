import crypto from "node:crypto";
import { publicBaseUrl } from "@/lib/seo";
import { readIntegrationSettings } from "@/lib/integration-settings";
import { getConfiguredBrandName } from "@/lib/brand-config";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const RESET_TOKEN_BYTES = 32;
export const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

export function createPasswordResetToken() {
  const rawToken = crypto.randomBytes(RESET_TOKEN_BYTES).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  return { rawToken, tokenHash };
}

export function hashPasswordResetToken(rawToken: string) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function getPasswordResetUrl(rawToken: string, requestOrigin: string) {
  const baseUrl = publicBaseUrl(requestOrigin);
  return `${baseUrl.replace(/\/$/, "")}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;
}

export async function sendPasswordResetEmail({
  email,
  recipientName,
  resetUrl,
}: {
  email: string;
  recipientName: string;
  resetUrl: string;
}) {
  const settings = await readIntegrationSettings();
  const apiKey = settings.resendApiKey;
  const from = settings.resendFromEmail || settings.emailFrom;

  if (!apiKey || !from) {
    if (process.env.NODE_ENV === "development") return { delivered: false, reason: "development-missing-email-config" as const };
    throw new Error("Password reset email provider is not configured");
  }

  const brandName = await getConfiguredBrandName();
  const safeRecipient = recipientName || "bạn";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: `Đặt lại mật khẩu ${brandName} của bạn`,
      text: `Xin chào ${safeRecipient},\n\nBạn vừa yêu cầu đặt lại mật khẩu ${brandName}. Liên kết có hiệu lực 30 phút và chỉ dùng được một lần:\n\n${resetUrl}\n\nNếu bạn không gửi yêu cầu này, hãy bỏ qua email.`,
      html: `<p>Xin chào ${escapeHtml(safeRecipient)},</p><p>Bạn vừa yêu cầu đặt lại mật khẩu ${escapeHtml(brandName)}.</p><p><a href="${escapeHtml(resetUrl)}">Đặt lại mật khẩu</a></p><p>Liên kết có hiệu lực 30 phút và chỉ dùng được một lần.</p><p>Nếu bạn không gửi yêu cầu này, hãy bỏ qua email.</p>`,
    }),
  });

  if (!response.ok) {
    throw new Error(`Password reset email failed with status ${response.status}`);
  }

  return { delivered: true as const };
}
