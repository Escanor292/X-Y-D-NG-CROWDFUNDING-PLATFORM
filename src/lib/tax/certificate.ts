import { randomBytes, randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { sendTransactionalEmail } from "@/lib/mail";
import { getSiteUrl } from "@/lib/seo";
import { getConfiguredBrandName } from "@/lib/brand-config";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-shared";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
import {
  classifyMoneyFlow,
  documentKindForFlow,
  documentKindLabel,
  formatCertificateCode,
  moneyFlowLabel,
  randomCertificateSerial,
  type MoneyFlow,
  type TaxDocumentKind,
} from "@/lib/tax/money-flow";

function siteUrl() {
  return getSiteUrl().replace(/\/$/, "");
}

async function nextCertificateCode(issuedAt = new Date()) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = formatCertificateCode(issuedAt, randomCertificateSerial(randomBytes(4)));
    const exists = await prisma.donation_certificates.findUnique({ where: { code }, select: { id: true } });
    if (!exists) return code;
  }
  return formatCertificateCode(issuedAt, randomUUID().replace(/-/g, "").slice(0, 4).toUpperCase());
}

export function certificatePublicUrl(code: string) {
  return `${siteUrl()}/chung-tu/${encodeURIComponent(code)}`;
}

export async function issueTaxDocumentForPledge(pledgeId: string) {
  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
    include: {
      campaigns: { select: { id: true, title: true, slug: true, creatorId: true, feeRate: true } },
      rewards: { select: { id: true, title: true, isPreorder: true } },
      support_tiers: { select: { creatorId: true, title: true } },
      users: { select: { id: true, email: true, name: true } },
      donation_certificate: true,
    },
  });

  if (!pledge || pledge.status !== "SUCCESS") {
    return { issued: false as const, reason: "pledge-not-success" as const };
  }

  const flow = classifyMoneyFlow({
    rewardId: pledge.rewardId,
    isPreorder: pledge.rewards?.isPreorder,
  });
  const documentKind = documentKindForFlow(flow);
  if (!documentKind) {
    return { issued: false as const, reason: "preorder-skipped" as const, flow };
  }

  if (pledge.donation_certificate) {
    return { issued: true as const, created: false as const, certificate: pledge.donation_certificate, flow };
  }

  const guestEmail = (pledge.email || pledge.users?.email || "").trim().toLowerCase() || null;
  const displayName = pledge.isAnonymous ? "Anonymous supporter" : (pledge.displayName || pledge.users?.name || "Guest");
  const now = new Date();
  const code = await nextCertificateCode(now);

  const certificate = await prisma.donation_certificates.create({
    data: {
      id: randomUUID(),
      code,
      pledgeId: pledge.id,
      campaignId: pledge.campaignId,
      creatorId: pledge.campaigns?.creatorId || pledge.support_tiers?.creatorId || null,
      backerUserId: pledge.userId,
      guestEmail,
      displayName,
      amount: pledge.amount,
      flowType: flow,
      documentKind,
      status: pledge.userId ? "CLAIMED" : "ISSUED",
      issuedAt: now,
      claimedAt: pledge.userId ? now : null,
      claimedByUserId: pledge.userId,
      updatedAt: now,
    },
  });

  return { issued: true as const, created: true as const, certificate, flow };
}

export async function sendCertificateEmail(code: string) {
  const certificate = await prisma.donation_certificates.findUnique({
    where: { code },
    include: {
      campaigns: { select: { title: true, slug: true } },
      pledges: { select: { transactionId: true, totalAmount: true } },
    },
  });
  if (!certificate?.guestEmail) {
    return { delivered: false as const, reason: "no-email" as const };
  }

  const brandName = await getConfiguredBrandName();
  const url = certificatePublicUrl(certificate.code);
  const kindLabel = documentKindLabel(certificate.documentKind as TaxDocumentKind);
  const flowLabel = moneyFlowLabel(certificate.flowType as MoneyFlow);
  const kindLabelVi = kindLabel === "Pledge certificate" ? "Giấy xác nhận ủng hộ" : "Biên nhận thanh toán";
  const flowLabelVi = flowLabel.startsWith("Support without")
    ? "ủng hộ không nhận quà"
    : flowLabel.includes("ships now")
      ? "quà tặng — giao ngay"
      : "quà tặng — đặt trước";
  const subject = `${kindLabelVi} ${certificate.code} — ${brandName}`;
  const text = [
    `Xin chào,`,
    ``,
    `Đây là ${kindLabelVi.toLowerCase()} cho khoản ${flowLabelVi}.`,
    `Mã: ${certificate.code}`,
    `Số tiền: ${Number(certificate.amount).toLocaleString("vi-VN")}₫`,
    certificate.campaigns?.title ? `Chiến dịch: ${certificate.campaigns.title}` : "",
    `Xem và in: ${url}`,
    ``,
    `Chứng từ này không phải hóa đơn VAT. Người gây quỹ sẽ xuất hóa đơn nếu bạn yêu cầu và họ đủ điều kiện.`,
    `Nếu bạn đăng nhập bằng đúng email này, chứng từ sẽ được lưu vào Kho của bạn.`,
  ].filter(Boolean).join("\n");

  const html = `
    <p>Xin chào,</p>
    <p>Đây là <strong>${escapeHtml(kindLabelVi)}</strong> cho khoản <strong>${escapeHtml(flowLabelVi)}</strong>.</p>
    <p>Mã: <strong>${escapeHtml(certificate.code)}</strong><br/>
    Số tiền: <strong>${Number(certificate.amount).toLocaleString("vi-VN")}₫</strong><br/>
    ${certificate.campaigns?.title ? `Chiến dịch: ${escapeHtml(certificate.campaigns.title)}<br/>` : ""}
    </p>
    <p><a href="${escapeHtml(url)}">Xem và in chứng từ</a></p>
    <p style="color:#666;font-size:13px">Chứng từ này <strong>không phải hóa đơn VAT</strong>. Người gây quỹ sẽ xuất hóa đơn nếu bạn yêu cầu và họ đủ điều kiện. Đăng nhập bằng đúng email này để lưu vào Kho của bạn.</p>
  `;

  const result = await sendTransactionalEmail({
    email: certificate.guestEmail,
    subject,
    text,
    html,
  });

  if (result.delivered) {
    await prisma.donation_certificates.update({
      where: { id: certificate.id },
      data: { emailSentAt: new Date(), updatedAt: new Date() },
    });
  }

  return result;
}

export async function claimCertificatesForUser(user: { id: string; email?: string | null }) {
  const email = user.email?.trim().toLowerCase();
  if (!email) return { claimed: 0 };

  const result = await prisma.donation_certificates.updateMany({
    where: {
      guestEmail: email,
      OR: [{ backerUserId: null }, { backerUserId: user.id }],
      status: { in: ["ISSUED", "CLAIMED"] },
    },
    data: {
      backerUserId: user.id,
      claimedByUserId: user.id,
      claimedAt: new Date(),
      status: "CLAIMED",
      updatedAt: new Date(),
    },
  });

  await prisma.pledges.updateMany({
    where: {
      userId: null,
      email,
      status: "SUCCESS",
    },
    data: {
      userId: user.id,
      updatedAt: new Date(),
    },
  });

  return { claimed: result.count };
}

export async function claimCertificateByCode(code: string, user: { id: string; email?: string | null }) {
  const certificate = await prisma.donation_certificates.findUnique({
    where: { code: code.trim().toUpperCase() },
  });
  if (!certificate || certificate.status === "REVOKED") {
    return { ok: false as const, reason: "not-found" as const };
  }

  const email = user.email?.trim().toLowerCase();
  const owns =
    certificate.backerUserId === user.id ||
    (email && certificate.guestEmail?.toLowerCase() === email);

  if (!owns) {
    return { ok: false as const, reason: "forbidden" as const };
  }

  const updated = await prisma.donation_certificates.update({
    where: { id: certificate.id },
    data: {
      backerUserId: user.id,
      claimedByUserId: user.id,
      claimedAt: certificate.claimedAt || new Date(),
      status: "CLAIMED",
      updatedAt: new Date(),
    },
  });

  if (!certificate.backerUserId) {
    await prisma.pledges.update({
      where: { id: certificate.pledgeId },
      data: { userId: user.id, updatedAt: new Date() },
    });
  }

  return { ok: true as const, certificate: updated };
}

export function certificateHtml(input: {
  code: string;
  documentKind: TaxDocumentKind;
  flowType: MoneyFlow;
  displayName: string;
  amount: number;
  amountWords?: string;
  campaignTitle?: string | null;
  creatorName?: string | null;
  creatorKycVerified?: boolean;
  transactionId?: string | null;
  issuedAt: Date;
  /** Full email of the holder — a private document, not masked */
  ownerEmail?: string | null;
  /** Full phone number of the holder — a private document, not masked */
  ownerPhone?: string | null;
  tipAmount?: number;
  verifyUrl?: string;
  brandName?: string;
}) {
  const brandName = input.brandName?.trim() || DEFAULT_BRAND_NAME;
  const escapedBrandName = escapeHtml(brandName);
  const escapedUpperBrand = escapeHtml(brandName.toLocaleUpperCase("vi-VN"));
  const amount = Number(input.amount).toLocaleString("vi-VN");
  const amountWords = input.amountWords || `${amount} ₫`;
  const issued = new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(input.issuedAt);
  const verifyUrl = input.verifyUrl || `https://fund.fitlhu.com/chung-tu/${input.code}`;
  const kycLabel = input.creatorKycVerified ? "Verified" : "Not verified";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Certificate ${escapeHtml(input.code)} — ${escapedBrandName}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700;900&display=swap');
    * { box-sizing: border-box; }
    body { font-family: Arial, sans-serif; background: #f3efe6; color: #1F4E79; margin: 0; padding: 24px; }
    .sheet {
      max-width: 780px; margin: 0 auto; background: #fff;
      border: 2px solid #c8d8b0; border-radius: 16px; padding: 40px 48px;
      position: relative;
    }
    .sheet::before {
      content: '';
      position: absolute; inset: 8px;
      border: 1px dashed #c8d8b0;
      border-radius: 12px;
      pointer-events: none;
    }
    /* Header */
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; padding-bottom: 20px; border-bottom: 2px solid #2E8B57; }
    .logo-block { display: flex; flex-direction: column; }
    .logo-name { font-family: 'Playfair Display', Georgia, serif; font-size: 22px; font-weight: 900; color: #2E8B57; letter-spacing: 0.06em; }
    .logo-sub { font-size: 11px; color: #6B7280; letter-spacing: 0.1em; text-transform: uppercase; margin-top: 2px; }
    .header-right { text-align: right; font-size: 12px; }
    .header-right .label { color: #6B7280; text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px; }
    .code-val { font-family: monospace; font-size: 15px; font-weight: 800; color: #1F4E79; letter-spacing: 0.1em; }
    /* Stamp seal */
    .stamp-outer {
      width: 88px; height: 88px; border-radius: 50%;
      border: 3px solid #2E8B57;
      display: flex; align-items: center; justify-content: center;
      text-align: center; font-size: 8px; font-weight: 800;
      color: #2E8B57; letter-spacing: 0.06em; line-height: 1.3;
      margin-top: 4px; padding: 4px;
      text-transform: uppercase;
    }
    /* Title */
    .title-block { text-align: center; margin: 20px 0 16px; }
    .main-title { font-family: 'Playfair Display', Georgia, serif; font-size: 26px; font-weight: 900; color: #1F4E79; letter-spacing: 0.04em; }
    .sub-title { font-family: 'Playfair Display', Georgia, serif; font-size: 14px; color: #2E8B57; font-weight: 700; margin-top: 4px; letter-spacing: 0.08em; }
    .divider { border: none; border-top: 1px solid #d1e4c0; margin: 16px 0; }
    /* Vinh danh block */
    .honor-block { background: #f0f7ec; border: 1px solid #c8e0b0; border-radius: 10px; padding: 16px 20px; margin-bottom: 20px; }
    .honor-label { font-size: 10px; color: #2E8B57; text-transform: uppercase; letter-spacing: 0.1em; font-weight: 700; margin-bottom: 6px; }
    .honor-name { font-family: 'Playfair Display', Georgia, serif; font-size: 20px; font-weight: 900; color: #1F4E79; }
    .honor-meta { font-size: 12px; color: #4B5563; margin-top: 4px; line-height: 1.6; }
    /* Info table */
    .info-table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 13px; }
    .info-table td { padding: 8px 0; border-bottom: 1px solid #e8f0e0; }
    .info-table td:first-child { color: #6B7280; width: 46%; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; }
    .info-table td:last-child { font-weight: 600; color: #1F4E79; }
    .amount-big { font-size: 18px; font-weight: 900; color: #2E8B57; }
    /* Gratitude */
    .gratitude { background: #fefdf9; border-left: 3px solid #2E8B57; padding: 12px 16px; margin: 16px 0; font-size: 12.5px; color: #374151; line-height: 1.7; font-style: italic; }
    /* Signature row */
    .sig-row { display: flex; gap: 32px; margin-top: 24px; }
    .sig-box { flex: 1; border: 1px solid #c8d8b0; border-radius: 8px; padding: 16px; text-align: center; min-height: 90px; }
    .sig-title { font-size: 11px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; margin-bottom: 4px; }
    .sig-name { font-size: 13px; font-weight: 700; color: #1F4E79; margin-top: 8px; }
    .sig-note { font-size: 10px; color: #9CA3AF; margin-top: 2px; }
    .sig-digital { font-size: 10px; color: #2E8B57; margin-top: 6px; }
    /* Footer */
    .cert-footer { margin-top: 20px; padding-top: 12px; border-top: 1px solid #e5e7eb; font-size: 10px; color: #9CA3AF; text-align: center; line-height: 1.6; }
    .disclaimer { font-size: 11px; color: #6B7280; background: #f9fafb; border-radius: 6px; padding: 10px 14px; margin-top: 14px; line-height: 1.6; }
    @media print {
      body { background: #fff; padding: 0; }
      .sheet { border: 1px solid #c8d8b0; border-radius: 0; box-shadow: none; }
      .sheet::before { display: none; }
    }
  </style>
</head>
<body>
  <div class="sheet">

    <!-- HEADER -->
    <div class="header">
      <div class="logo-block">
        <span class="logo-name">🌱 ${escapedBrandName}</span>
        <span class="logo-sub">Community crowdfunding platform</span>
      </div>
      <div class="header-right">
        <div class="label">Verification code</div>
        <div class="code-val">${escapeHtml(input.code)}</div>
        <div class="stamp-outer">${escapedUpperBrand}<br/>·<br/>DOCUMENT<br/>ELECTRONIC</div>
      </div>
    </div>

    <!-- TITLE -->
    <div class="title-block">
      <div class="main-title">CERTIFICATE</div>
      <div class="sub-title">A GOLDEN HEART BESIDE YOU</div>
    </div>
    <hr class="divider" />

    <!-- VINH DANH -->
    <div class="honor-block">
      <div class="honor-label">With respect, we honor and give thanks</div>
      <div class="honor-name">${escapeHtml(input.displayName)}</div>
      <div class="honor-meta">
        ${input.ownerEmail ? `Email: ${escapeHtml(input.ownerEmail)}` : ""}
        ${input.ownerPhone ? `&nbsp;&nbsp;|&nbsp;&nbsp;Phone: ${escapeHtml(input.ownerPhone)}` : ""}
      </div>
      <div class="honor-meta" style="margin-top:4px">Voluntarily contributed, with no product or reward, in support of:</div>
    </div>

    <!-- PROJECT AND DETAILS -->
    <table class="info-table">
      ${input.campaignTitle ? `<tr><td>Campaign name</td><td>${escapeHtml(input.campaignTitle)}</td></tr>` : ""}
      ${input.creatorName ? `<tr><td>Fundraiser</td><td>${escapeHtml(input.creatorName)} <span style="font-size:11px;color:#6B7280;">(${kycLabel})</span></td></tr>` : ""}
      <tr><td>Type</td><td>Voluntary donation with no reward</td></tr>
      ${input.transactionId ? `<tr><td>Transaction code</td><td style="font-family:monospace;font-size:12px">${escapeHtml(input.transactionId)}</td></tr>` : ""}
      <tr>
        <td>Amount</td>
        <td>
          <span class="amount-big">${amount} ₫</span><br/>
          <span style="font-size:11px;color:#4B5563;">(${escapeHtml(amountWords)})</span>
        </td>
      </tr>
      ${input.tipAmount && input.tipAmount > 0 ? `<tr><td>Also support the platform</td><td>${Number(input.tipAmount).toLocaleString("vi-VN")} ₫</td></tr>` : ""}
      <tr><td>Method</td><td>Intermediary bank account transfer</td></tr>
      <tr><td>Issued at</td><td>${escapeHtml(issued)}</td></tr>
      <tr><td>Honoree name</td><td>${escapeHtml(input.displayName)}</td></tr>
    </table>

    <!-- THANK YOU -->
    <div class="gratitude">
      Thank you for trusting this campaign and choosing to walk with it on ${escapedBrandName}. Your generosity is a
      precious source of motivation for the fundraiser and the community. This document records your voluntary
      contribution as a meaningful mark of goodwill.
    </div>

    <!-- SIGNATURE -->
    <div style="font-size:12px;color:#6B7280;margin-bottom:8px;">Issued: ${escapeHtml(issued)}</div>
    <div class="sig-row">
      <div class="sig-box">
        <div class="sig-title">Platform representative</div>
        <div class="sig-title">${escapedBrandName}</div>
        <div class="sig-digital">✦ System digital signature ✦</div>
        <div class="sig-name">Operations</div>
        <div class="sig-note">Issued automatically and verifiable at the link below</div>
      </div>
      <div class="sig-box">
        <div class="sig-title">Fundraiser</div>
        ${input.creatorName ? `<div class="sig-name">${escapeHtml(input.creatorName)}</div>` : ""}
        <div class="sig-note" style="margin-top:10px">Document issued by the marketplace.<br/>The creator confirms during reconciliation.</div>
      </div>
    </div>

    <!-- DISCLAIMER -->
    <div class="disclaimer">
      ⓘ This is an internal payment-reconciliation document issued automatically by ${escapedBrandName} after the money is confirmed in
      the intermediary bank account. <strong>It is not a VAT invoice or an e-invoice under Decree 123/2020/ND-CP.</strong>
    </div>

    <!-- FOOTER -->
    <div class="cert-footer">
      Reconciliation: <strong>${escapeHtml(verifyUrl)}</strong>
    </div>

  </div>
</body>
</html>`;
}
