"use client";

import Link from "next/link";
import { useEffect, useId, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import { useI18n } from "@/i18n";
import { getRelativeLuminance } from "@/lib/color-shared";
import { formatVND } from "@/lib/utils";

export type CertificateDocumentData = {
  code: string;
  displayName: string;
  email?: string | null;
  phone?: string | null;
  campaignTitle?: string | null;
  campaignHref?: string | null;
  creatorName?: string | null;
  kycVerified?: boolean;
  kycLabel?: string | null;
  flowLabel: string;
  flowCode?: string;
  transactionId?: string | null;
  amount: number;
  amountWords: string;
  tipAmount?: number;
  paymentLabel: string;
  paymentCode?: string;
  issuedFormatted: string;
  verifyUrl: string;
};

function SealStamp({ brandName }: { brandName: string }) {
  const uid = useId().replace(/:/g, "");
  const topId = `${uid}-top`;
  const botId = `${uid}-bot`;
  return (
    <svg
      width="96"
      height="96"
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label={`${brandName} verification seal`}
      role="img"
    >
      <circle cx="48" cy="48" r="44" stroke="var(--app-pgreen, #2E8B57)" strokeWidth="2.5" />
      <circle cx="48" cy="48" r="38" stroke="var(--app-pgreen, #2E8B57)" strokeWidth="1" strokeDasharray="4 3" />
      <path id={topId} d="M 14 48 A 34 34 0 0 1 82 48" fill="none" />
      <text fontSize="8" fontWeight="800" fill="var(--app-pgreen, #2E8B57)" letterSpacing="1.5">
        <textPath href={`#${topId}`} startOffset="12%">
          {`${brandName.toLocaleUpperCase("vi-VN")} · ELECTRONIC DOCUMENT`}
        </textPath>
      </text>
      <text x="48" y="52" textAnchor="middle" fontSize="22" fill="var(--app-pgreen, #2E8B57)">
        🌱
      </text>
      <path id={botId} d="M 14 48 A 34 34 0 0 0 82 48" fill="none" />
      <text fontSize="7.5" fontWeight="700" fill="var(--app-muted, #6B7280)" letterSpacing="1">
        <textPath href={`#${botId}`} startOffset="18%">
          COMMUNITY CROWDFUNDING
        </textPath>
      </text>
    </svg>
  );
}

function QRCodeImg({ url, size = 80 }: { url: string; size?: number }) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    const candidate =
      typeof window !== "undefined"
        ? getComputedStyle(document.documentElement).getPropertyValue("--app-dblue").trim()
        : "";
    const lum = candidate ? getRelativeLuminance(candidate) : null;
    const darkColor = lum !== null && lum <= 0.25 ? candidate : "#1F4E79";

    QRCode.toDataURL(url, {
      width: size,
      margin: 1,
      color: { dark: darkColor, light: "#FFFFFF" },
    })
      .then((src) => {
        if (active) setDataUrl(src);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [url, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-lg border border-pgreen/30 bg-slate-50"
        aria-label={`Verification QR: ${url}`}
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt={`Verification QR: ${url}`}
      width={size}
      height={size}
      className="rounded-lg border border-pgreen/30"
    />
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex justify-between gap-4 py-2.5">
      <dt className="w-28 shrink-0 pt-0.5 text-[0.6875rem] uppercase tracking-widest text-gray-400 sm:w-44">
        {label}
      </dt>
      <dd className="text-right font-semibold text-dblue">{children}</dd>
    </div>
  );
}

export function CertificateDocument({
  data,
  children,
}: {
  data: CertificateDocumentData;
  children?: ReactNode;
}) {
  const { t } = useI18n();
  const brandName = t("brand.name");

  return (
    <article
      style={{ fontFamily: "var(--font-playfair), 'Playfair Display', Georgia, serif" }}
      className="relative mx-auto w-full max-w-[780px] rounded-2xl border-2 border-pgreen/35 bg-white px-5 py-6 shadow-sm sm:px-10 sm:py-9"
      aria-label={`Certificate ${data.code}`}
    >
      <div
        className="pointer-events-none absolute inset-2 rounded-xl border border-dashed border-pgreen/35 print:hidden"
        aria-hidden
      />

      <header className="mb-5 flex items-start justify-between border-b-2 border-pgreen pb-5">
        <div>
          <p className="font-display text-xl font-black tracking-wide text-pgreen">🌱 {brandName}</p>
          <p className="mt-0.5 text-[0.6875rem] uppercase tracking-widest text-gray-500">
            Community crowdfunding platform
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="text-right">
            <p className="text-[0.625rem] uppercase tracking-widest text-gray-400">Verification code</p>
            <p className="font-mono text-sm font-black tracking-[0.12em] text-dblue sm:text-base">
              {data.code}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <SealStamp brandName={brandName} />
            <QRCodeImg url={data.verifyUrl} size={80} />
          </div>
        </div>
      </header>

      <div className="my-5 text-center">
        <h1 className="font-display text-2xl font-black leading-tight tracking-wide text-dblue sm:text-3xl">
          CERTIFICATE
        </h1>
        <p className="font-display mt-1 text-sm font-bold tracking-[0.1em] text-pgreen">
          A GOLDEN HEART BESIDE YOU
        </p>
      </div>

      <hr className="my-4 border-pgreen/25" />

      <section className="mb-5 rounded-xl border border-pgreen/30 bg-pgreen/5 px-5 py-4" aria-label="Supporter info">
        <p className="mb-1.5 text-[0.625rem] font-black uppercase tracking-widest text-pgreen">
          With respect, we honor and give thanks
        </p>
        <p className="font-display text-xl font-black text-dblue">{data.displayName}</p>
        {(data.email || data.phone) && (
          <p className="mt-1 text-xs text-gray-500">
            {data.email && <>Email: {data.email}</>}
            {data.email && data.phone && <>&nbsp;&nbsp;|&nbsp;&nbsp;</>}
            {data.phone && <>Phone: {data.phone}</>}
          </p>
        )}
        <p className="mt-2 text-xs leading-relaxed text-gray-500">
          Voluntarily contributed, with no product or reward, in support of:
        </p>
      </section>

      <section aria-label="Contribution details">
        <dl className="divide-y divide-pgreen/15 text-sm">
          {data.campaignTitle ? (
            <Row label="Campaign name">
              {data.campaignHref ? (
                <Link href={data.campaignHref} className="text-pgreen hover:underline">
                  {data.campaignTitle}
                </Link>
              ) : (
                data.campaignTitle
              )}
            </Row>
          ) : null}
          {data.creatorName ? (
            <Row label="Fundraiser">
              {data.creatorName}{" "}
              {data.kycLabel ? (
                <span
                  className={`ml-1 rounded-full px-1.5 py-0.5 text-[0.6875rem] font-bold ${data.kycVerified ? "bg-pgreen/10 text-pgreen" : "bg-gray-100 text-gray-500"
                    }`}
                >
                  {data.kycLabel}
                </span>
              ) : null}
            </Row>
          ) : null}
          <Row label="Type">
            {data.flowLabel}
          </Row>
          {data.transactionId ? (
            <Row label="Transaction code">
              <span className="break-all font-mono text-xs font-normal">{data.transactionId}</span>
            </Row>
          ) : null}
          <div className="flex justify-between gap-4 py-2.5">
            <dt className="w-28 shrink-0 pt-0.5 text-[0.6875rem] uppercase tracking-widest text-gray-400 sm:w-44">
              Amount
            </dt>
            <dd className="text-right">
              <span className="text-xl font-black text-pgreen">{formatVND(data.amount)}</span>
              <br />
              <span className="text-[0.6875rem] font-normal text-gray-500">({data.amountWords})</span>
            </dd>
          </div>
          {data.tipAmount && data.tipAmount > 0 ? (
            <Row label="Also support the platform">{formatVND(data.tipAmount)}</Row>
          ) : null}
          <Row label="Method">
            {data.paymentLabel}
          </Row>
          <Row label="Issued at">{data.issuedFormatted}</Row>
          <Row label="Honoree name">{data.displayName}</Row>
        </dl>
      </section>

      <blockquote className="my-5 rounded-xl border border-pgreen/20 bg-cream/60 px-4 py-3 text-sm italic leading-relaxed text-gray-600">
        Thank you for trusting {brandName} and choosing to walk with this campaign. Your generosity
        is a real encouragement for the fundraiser and the community. This document records your
        voluntary contribution as a mark of goodwill.
      </blockquote>

      <p className="mb-4 text-right text-xs text-gray-500">Issued on: {data.issuedFormatted}</p>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-5">
        <div className="rounded-xl border border-pgreen/35 p-4 text-center">
          <p className="text-[0.6875rem] font-bold uppercase tracking-widest text-gray-400">Platform representative</p>
          <p className="mb-2 text-[0.6875rem] font-bold uppercase tracking-widest text-gray-400">{brandName}</p>
          <p className="my-3 text-xs font-bold text-pgreen">✦ System digital signature ✦</p>
          <p className="text-sm font-bold text-dblue">Operations</p>
          <p className="mt-1 text-[0.625rem] text-gray-400">Issued automatically — verify at the link below</p>
        </div>
        <div className="rounded-xl border border-pgreen/35 p-4 text-center">
          <p className="mb-2 text-[0.6875rem] font-bold uppercase tracking-widest text-gray-400">Fundraiser</p>
          {data.creatorName ? <p className="mb-1 text-sm font-bold text-dblue">{data.creatorName}</p> : null}
          <p className="mt-2 text-[0.625rem] leading-relaxed text-gray-400">
            Document issued by the marketplace.
            <br />
            The creator confirms during reconciliation.
          </p>
        </div>
      </div>

      <aside className="mb-5 rounded-xl bg-gray-50 px-4 py-3 text-xs leading-relaxed text-gray-500">
        <span className="font-bold text-dblue">⚠ Note:</span> This is an internal payment-reconciliation document,{" "}
        <strong>not a VAT invoice or an e-invoice under Decree 123/2020/ND-CP</strong>. It is issued only after
        an admin confirms the money has reached the intermediary bank account.
      </aside>

      <footer className="border-t border-gray-100 pt-4 text-center text-[0.6875rem] leading-relaxed text-gray-400">
        Reconciliation:{" "}
        <a href={data.verifyUrl} className="break-all font-medium text-pgreen hover:underline">
          {data.verifyUrl}
        </a>
      </footer>

      {children ? <div className="mt-6 flex flex-wrap gap-3 print:hidden">{children}</div> : null}
    </article>
  );
}
