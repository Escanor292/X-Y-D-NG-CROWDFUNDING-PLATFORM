import nodemailer from "nodemailer";
import { readIntegrationSettings } from "@/lib/integration-settings";
import { getConfiguredBrandName } from "@/lib/brand-config";

export async function sendTransactionalEmail({
  email,
  subject,
  text,
  html,
}: {
  email: string;
  subject: string;
  text: string;
  html: string;
}) {
  const settings = await readIntegrationSettings();

  // Gmail SMTP (tạm thời, dùng khi chưa verify domain Resend)
  const gmailUser = settings.gmailSmtpUser;
  const gmailPass = settings.gmailSmtpAppPassword;
  if (gmailUser && gmailPass) {
    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user: gmailUser, pass: gmailPass },
      });
      await transporter.sendMail({
        from: gmailUser,
        to: email,
        subject,
        text,
        html,
      });
      return { delivered: true as const };
    } catch (error) {
      console.warn("[MAIL] Gmail SMTP send failed", error);
      return { delivered: false as const, reason: "gmail-smtp-failed" as const };
    }
  }

  // Resend (ưu tiên khi domain đã verify)
  const apiKey = settings.resendApiKey;
  const from = settings.resendFromEmail || settings.emailFrom;

  if (!apiKey || !from) {
    return { delivered: false as const, reason: "missing-email-config" as const };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [email], subject, text, html }),
  });

  if (!response.ok) {
    return { delivered: false as const, reason: `provider-${response.status}` as const };
  }

  return { delivered: true as const };
}

export type NotificationEmailInput = {
  email?: string | null;
  name?: string | null;
  title: string;
  message: string;
  href?: string | null;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function absoluteUrl(path?: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const base = (
    process.env.NEXTAUTH_URL ||
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000"
  ).replace(/\/+$/, "");
  return `${base}${path.startsWith("/") ? "" : "/"}${path}`;
}

/**
 * Gửi email cho một thông báo trong ứng dụng (cùng nội dung với bảng notifications).
 * Không bao giờ ném lỗi: thiếu cấu hình Resend thì trả delivered=false và bỏ qua.
 */
export async function sendNotificationEmail(input: NotificationEmailInput) {
  const email = typeof input.email === "string" ? input.email.trim() : "";
  if (!email) return { delivered: false as const, reason: "missing-recipient" as const };

  const brandName = await getConfiguredBrandName();
  const link = absoluteUrl(input.href);
  const greeting = input.name?.trim() ? `Xin chào ${input.name.trim()},` : "Xin chào,";
  const lines = [greeting, "", input.title, input.message];
  if (link) lines.push("", `Xem chi tiết: ${link}`);
  lines.push("", brandName);

  const html = [
    '<div style="font-family:sans-serif;line-height:1.6;color:#0f172a">',
    `<p>${escapeHtml(greeting)}</p>`,
    `<h2 style="font-size:16px;margin:16px 0 8px">${escapeHtml(input.title)}</h2>`,
    `<p>${escapeHtml(input.message).replace(/\n/g, "<br/>")}</p>`,
    link ? `<p><a href="${escapeHtml(link)}">Xem chi tiết trên ${escapeHtml(brandName)}</a></p>` : "",
    `<p style="color:#64748b">${escapeHtml(brandName)}</p>`,
    "</div>",
  ].join("");

  try {
    return await sendTransactionalEmail({
      email,
      subject: input.title,
      text: lines.join("\n"),
      html,
    });
  } catch (error) {
    console.warn("[MAIL] sendNotificationEmail failed", error);
    return { delivered: false as const, reason: "send-failed" as const };
  }
}