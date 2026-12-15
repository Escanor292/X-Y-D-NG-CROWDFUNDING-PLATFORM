import type { Metadata } from 'next';
import { extractTextFromDescription } from '@/lib/utils';

export const SITE_NAME = 'Tử Tế Fund';
export const SITE_TAGLINE = 'Kindness plants the future';
export const SITE_DESCRIPTION =
  'Community fundraising in Vietnam: KYC-checked campaigns, money held in escrow until delivery, and written payout rules.';
export const DEFAULT_OG_PATH = '/images/hero-bg.jpg';
export const GA4_ID_PATTERN = /^(G|GT|AW)-[A-Z0-9]{4,20}$/;

export function getSiteUrl(): string {
  return publicBaseUrl();
}

function hostnameOf(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    return new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function isLocalHost(value: string): boolean {
  const host = hostnameOf(value);
  return !host || host === "localhost" || host === "127.0.0.1" || host === "::1" || host.endsWith(".local");
}

function withProtocol(value: string): string {
  const trimmed = value.trim().replace(/\/$/, "");
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

/** Ignore NEXTAUTH_URL when it is localhost. The live site must use the request host or the Vercel domain. */
export function publicBaseUrl(requestOrigin?: string | null): string {
  if (requestOrigin && !isLocalHost(requestOrigin)) return requestOrigin.replace(/\/$/, "");

  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
    process.env.AUTH_URL,
    process.env.NEXTAUTH_URL,
  ];
  for (const candidate of candidates) {
    if (!candidate || isLocalHost(candidate)) continue;
    return withProtocol(candidate);
  }

  const local = process.env.NEXTAUTH_URL || process.env.AUTH_URL || requestOrigin || "http://localhost:3000";
  return withProtocol(local);
}

export function publicBaseUrlFromRequest(request: {
  nextUrl: { origin: string };
  headers: { get(name: string): string | null };
}): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  if (forwardedHost && isLocalHost(request.nextUrl.origin)) {
    const host = forwardedHost.split(",")[0].trim();
    const proto = (request.headers.get("x-forwarded-proto") || "https").split(",")[0].trim();
    return publicBaseUrl(`${proto}://${host}`);
  }
  return publicBaseUrl(request.nextUrl.origin);
}

export function absoluteUrl(path = '/'): string {
  const base = getSiteUrl();
  if (!path || path === '/') return base;
  if (/^https?:\/\//i.test(path)) return path;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export function toPlainDescription(input?: string | null, max = 160): string {
  const text = extractTextFromDescription(String(input || ''))
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return SITE_DESCRIPTION;
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(1, max - 1)).trimEnd()}…`;
}

export function pickImageUrl(...candidates: Array<string | null | undefined>): string {
  for (const value of candidates) {
    const url = String(value || '').trim();
    if (url) return /^https?:\/\//i.test(url) ? url : absoluteUrl(url);
  }
  return absoluteUrl(DEFAULT_OG_PATH);
}

export function normalizeGa4Id(raw?: string | null): string | null {
  const value = String(raw || '').trim().toUpperCase();
  if (!value) return null;
  return GA4_ID_PATTERN.test(value) ? value : null;
}

type SocialMetaInput = {
  title: string;
  description?: string | null;
  path: string;
  image?: string | null;
  type?: 'website' | 'article';
  index?: boolean;
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  brandName?: string;
};

export function buildSocialMetadata(input: SocialMetaInput): Metadata {
  const siteName = input.brandName?.trim() || SITE_NAME;
  const pageTitle = input.title.trim();
  const fullTitle = pageTitle.includes(siteName) ? pageTitle : `${pageTitle} | ${siteName}`;
  const description = toPlainDescription(input.description);
  const url = absoluteUrl(input.path);
  const image = pickImageUrl(input.image);
  const index = input.index !== false;

  const ogType = input.type || 'website';
  return {
    title: pageTitle.includes(siteName) ? { absolute: fullTitle } : pageTitle,
    description,
    alternates: { canonical: url },
    robots: { index, follow: index },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName,
      locale: 'vi_VN',
      type: ogType,
      images: [{ url: image, width: 1200, height: 630, alt: pageTitle }],
      ...(ogType === 'article'
        ? {
            publishedTime: input.publishedTime,
            modifiedTime: input.modifiedTime,
            authors: input.authors,
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [image],
    },
  };
}
