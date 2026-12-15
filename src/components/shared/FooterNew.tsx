"use client";

import Link from "next/link";
import BrandMark from "@/components/layout/BrandMark";
import { SiteLogo } from "@/components/layout/SiteLogo";
import { useI18n } from "@/i18n";
import { openCookieSettings } from "@/lib/analytics-client";

export default function FooterNew({
  logoUrl = null,
  hideWordmark = false,
  contactEmail = "hello@fund.fitlhu.com",
}: {
  logoUrl?: string | null;
  hideWordmark?: boolean;
  contactEmail?: string;
}) {
  const { t } = useI18n();

  return (
    <footer
      id="ho-tro"
      className="site-footer bg-dblue px-4 py-8 pb-24 text-white transition-colors duration-300 sm:px-6 md:py-12 md:pb-12 dark:bg-gray-900"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4 md:gap-8">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2 mb-4">
            <SiteLogo url={logoUrl} size="footer" hideWordmark={hideWordmark} />
            {!hideWordmark && <BrandMark className="font-display text-lg font-bold" />}
          </div>
          <p className="text-sm leading-relaxed text-white/60">
            {t("footer.tagline")}
          </p>
        </div>

        <div>
          <h4 className="font-semibold mb-4 text-sm">{t("footer.explore")}</h4>
          <div className="space-y-2 text-sm text-white/60">
            <Link href="/campaigns" className="block cursor-pointer transition hover:opacity-100">
              {t("footer.campaigns")}
            </Link>
            <Link href="/gioi-thieu" className="block cursor-pointer transition hover:opacity-100">
              {t("footer.about")}
            </Link>
            <Link href="/lookup" className="block cursor-pointer transition hover:opacity-100">
              {t("footer.lookup")}
            </Link>
          </div>
        </div>

        <div>
          <h4 className="font-semibold mb-4 text-sm">{t("footer.support")}</h4>
          <div className="space-y-2 text-sm text-white/60">
            <Link href="/huong-dan/creator" className="block cursor-pointer transition hover:opacity-100">
              {t("footer.creatorGuide")}
            </Link>
            <Link href="/upgrade" className="block cursor-pointer transition hover:opacity-100">
              {t("nav.upgrade")}
            </Link>
            <Link href="/policy/terms" className="block cursor-pointer transition hover:opacity-100">
              {t("footer.terms")}
            </Link>
            <Link href="/policy/privacy" className="block cursor-pointer transition hover:opacity-100">
              {t("footer.privacy")}
            </Link>
            <Link href="/policy/cookies" className="block cursor-pointer transition hover:opacity-100">
              Chính sách Cookie
            </Link>
            <Link href="/dashboard/privacy" className="block cursor-pointer transition hover:opacity-100">
              Quyền riêng tư & Dữ liệu
            </Link>
            <button
              type="button"
              onClick={openCookieSettings}
              className="block cursor-pointer text-left transition hover:opacity-100"
            >
              Cài đặt Cookie
            </button>
            <Link href="/huong-dan/thue" className="block cursor-pointer transition hover:opacity-100">
              {t("footer.taxGuide")}
            </Link>
            <Link href="/policy" className="block cursor-pointer transition hover:opacity-100">
              {t("footer.allPolicies")}
            </Link>
            <Link href="/gop-y" className="block cursor-pointer transition hover:opacity-100">
              {t("footer.feedback")}
            </Link>
          </div>
        </div>

        <div>
          <h4 className="font-semibold mb-4 text-sm">{t("footer.contact")}</h4>
          <div className="space-y-2 text-sm text-white/60">
            <p>
              <a href={`mailto:${contactEmail}`} className="transition hover:opacity-100">
                {contactEmail}
              </a>
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-7xl border-t border-white/10 pt-6 text-center text-xs text-white/40">
        {t("footer.rights", { brand: t("brand.name") })}
      </div>
    </footer>
  );
}
