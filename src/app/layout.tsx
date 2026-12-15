import type { Metadata, Viewport } from "next";
import { Nunito, Playfair_Display, Source_Sans_3, Be_Vietnam_Pro, Montserrat, Lora, Inter, Roboto } from "next/font/google";
import "./globals.css";
import "./dark-compat.css";
import "./light-compat.css";
import { Providers } from "@/components/shared/Providers";
import { CartProvider } from "@/components/products/CartProvider";
import { SiteFrame } from "@/components/layout/SiteFrame";
import ThemedToaster from "@/components/layout/ThemedToaster";
import { Ga4Script } from "@/components/seo/Ga4Script";
import { CookieConsentBanner } from "@/components/shared/CookieConsentBanner";
import { getGa4MeasurementId, getSystemBanner } from "@/lib/platform-settings";
import { DEFAULT_OG_PATH, SITE_DESCRIPTION, SITE_TAGLINE, getSiteUrl } from "@/lib/seo";
import { PREFERENCE_BOOTSTRAP_SCRIPT } from "@/lib/preferences";
import { getTypographyConfig, buildTypographyCssVars } from "@/lib/typography-config";
import { resolveFontVar } from "@/lib/typography-shared";
import { TypographyApplier } from "@/components/layout/TypographyApplier";
import { getColorConfig, buildColorCssVars } from "@/lib/color-config";
import { getBrandConfig } from "@/lib/brand-config";
import { readIntegrationSettings } from "@/lib/integration-settings";
import { getRadiusConfig, buildRadiusCssVars } from "@/lib/radius-config";
import { DEFAULT_ICON_PATH, iconMime } from "@/lib/brand-shared";

const playfair = Playfair_Display({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "700", "800"],
  variable: "--font-playfair",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "600", "700"],
  variable: "--font-source-sans",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "700"],
  variable: "--font-nunito",
  display: "swap",
  preload: false,
});

const beVietnam = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "600", "700"],
  variable: "--font-be-vietnam",
  display: "swap",
  preload: false,
});

const montserrat = Montserrat({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "700"],
  variable: "--font-montserrat",
  display: "swap",
  preload: false,
});

const lora = Lora({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: "--font-lora",
  display: "swap",
  preload: false,
});

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "600", "700"],
  variable: "--font-inter",
  display: "swap",
  preload: false,
});

const roboto = Roboto({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "700"],
  variable: "--font-roboto",
  display: "swap",
  preload: false,
});

/**
 * Mốc phiên bản giao diện.
 * "1.0" = Giao diện CẢI TIẾN (token bo góc + khung trang + cỡ chữ fluid,
 * tối ưu chung cho web và điện thoại).
 * Giao diện cũ không có thuộc tính này. Khi báo lỗi, đọc
 * <html data-ui-version> để biết đang chạy bản nào. Đổi số ở đây là đổi toàn site.
 */
// Không export: App Router chỉ cho layout export metadata/viewport/default...,
// export thêm hằng số sẽ làm vỡ type-check của .next/types.
const UI_VERSION = "1.0";

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#10b981" },
    { media: "(prefers-color-scheme: dark)", color: "#091428" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const siteUrl = getSiteUrl();

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrandConfig();
  const brandName = brand.brandName;
  const icon = brand.iconUrl || DEFAULT_ICON_PATH;
  const type = iconMime(icon);
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: `${brandName} - ${SITE_TAGLINE} | Community crowdfunding platform`,
      template: `%s | ${brandName}`,
    },
    description: SITE_DESCRIPTION,
    applicationName: brandName,
    keywords: ["fundraising", "crowdfunding", brandName, "campaign", "charity", "Vietnam"],
    icons: {
      icon: [{ url: icon, type }],
      apple: [{ url: icon }],
      shortcut: [{ url: icon }],
    },
    openGraph: {
      type: "website",
      locale: "vi_VN",
      siteName: brandName,
      title: `${brandName} - ${SITE_TAGLINE}`,
      description: SITE_DESCRIPTION,
      url: siteUrl,
      images: [{ url: DEFAULT_OG_PATH, width: 1200, height: 630, alt: brandName }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${brandName} - ${SITE_TAGLINE}`,
      description: SITE_DESCRIPTION,
      images: [DEFAULT_OG_PATH],
    },
    robots: { index: true, follow: true },
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: brandName,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [ga4MeasurementId, typographyConfig, colorConfig, radiusConfig, brand, banner, contactSettings] = await Promise.all([
    getGa4MeasurementId(),
    getTypographyConfig(),
    getColorConfig(),
    getRadiusConfig(),
    getBrandConfig(),
    getSystemBanner(),
    readIntegrationSettings(),
  ]);
  const contactEmail = contactSettings.platformPhone || "hello@fund.fitlhu.com";

  const fontVariables = `${playfair.variable} ${sourceSans.variable} ${nunito.variable} ${beVietnam.variable} ${montserrat.variable} ${lora.variable} ${inter.variable} ${roboto.variable}`;

  const typographyStyle = {
    "--app-font-display": resolveFontVar(typographyConfig.headingFont, "heading"),
    "--app-font-body": resolveFontVar(typographyConfig.bodyFont, "body"),
    "--app-font-scale": String(typographyConfig.fontScale),
    "--app-line-height": String(typographyConfig.lineHeight),
    fontSize: `calc(${typographyConfig.fontScale} * 16px)`,
  } as React.CSSProperties;

  return (
    <html
      lang="vi"
      data-ui-version={UI_VERSION}
      data-button-mode={colorConfig.buttonMode || "gradient"}
      className={fontVariables}
      style={typographyStyle}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFERENCE_BOOTSTRAP_SCRIPT }} />
        <style id="color-vars" dangerouslySetInnerHTML={{ __html: buildColorCssVars(colorConfig) }} />
        <style id="typography-vars" dangerouslySetInnerHTML={{ __html: buildTypographyCssVars(typographyConfig) }} />
        {/* Bo góc áp dụng toàn site — chỉnh tại Design System → Bo góc */}
        <style id="radius-vars" dangerouslySetInnerHTML={{ __html: buildRadiusCssVars(radiusConfig) }} />
      </head>
      <body
        style={{
          fontFamily: "var(--app-font-body), var(--font-source-sans), system-ui, sans-serif",
          lineHeight: "var(--app-line-height)",
        }}
      >
        <TypographyApplier config={typographyConfig} />
        <Ga4Script measurementId={ga4MeasurementId} />
        <Providers brandName={brand.brandName}>
          <CartProvider>
            <ThemedToaster />
            <CookieConsentBanner />
            <SiteFrame
              logoUrl={brand.logoUrl}
              hideWordmark={brand.hideWordmark}
              contactEmail={contactEmail}
              banner={banner.enabled ? { message: banner.message, href: banner.href } : null}
            >{children}</SiteFrame>
          </CartProvider>
        </Providers>
      </body>
    </html>
  );
}
