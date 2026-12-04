'use client';

import Link from 'next/link';
import { Rocket, Compass } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import type { HeroMark, HeroMode, HeroSlide } from '@/lib/brand-shared';
import { HeroVisualCard } from '@/components/shared/HeroVisualCard';

interface PlatformStats {
  totalFunds: string;
  successfulCampaigns: number;
  totalBackers: number;
}

export default function HeroSection({
  visual,
}: {
  visual?: {
    mode: HeroMode;
    heroMark?: HeroMark;
    intervalSec: number;
    slides: HeroSlide[];
  };
}) {
  const { t, locale } = useI18n();
  const nf = locale === 'en' ? 'en-US' : 'vi-VN';
  const [stats, setStats] = useState<PlatformStats | null>(null);
  useEffect(() => {
    const controller = new AbortController();

    async function fetchStats() {
      try {
        const response = await fetch(`/api/stats?locale=${locale}`, {
          signal: controller.signal,
          cache: 'no-store',
        });

        if (!response.ok) {
          setStats({
            totalFunds: locale === "vi" ? "2.5 tỷ" : "2.5 billion",
            successfulCampaigns: 1250,
            totalBackers: 15000,
          });
          return;
        }

        const data: PlatformStats = await response.json();

        if (!controller.signal.aborted) {
          setStats(data);
        }
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          return;
        }
        console.error('Error fetching stats:', error);

        setStats({
          totalFunds: locale === "vi" ? "2.5 tỷ" : "2.5 billion",
          successfulCampaigns: 1250,
          totalBackers: 15000,
        });
      }
    }

    fetchStats();

    return () => controller.abort();
  }, []);

  const backers = stats ? stats.totalBackers.toLocaleString(nf) : '...';
  const success = stats ? stats.successfulCampaigns.toLocaleString(nf) : '...';

  return (
    <section className="hero-canvas page-gutter-x relative overflow-hidden pb-8 pt-4 lg:pb-10 lg:pt-6">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div
          className="absolute top-10 left-[5%] w-96 h-96 bg-gradient-to-br from-fgreen/20 via-fgreen/8 to-transparent rounded-full blur-3xl opacity-70 dark:opacity-30"
          style={{ animation: 'pulse 8s ease-in-out infinite' }}
        />
        <div
          className="absolute top-32 right-[8%] w-80 h-80 bg-gradient-to-tl from-tblue/15 via-transparent to-transparent rounded-full blur-3xl opacity-60 dark:opacity-25"
          style={{ animation: 'pulse 10s ease-in-out 2s infinite' }}
        />
        <div className="absolute -bottom-32 left-1/4 w-96 h-96 bg-gradient-to-tr from-pgreen/12 via-transparent to-transparent rounded-full blur-3xl opacity-50 dark:opacity-20" />
        <div className="absolute top-1/3 right-0 w-72 h-72 bg-gradient-to-l from-ebrown/8 to-transparent rounded-full blur-3xl opacity-40 dark:opacity-15" />
      </div>

      <div className="relative z-10 mx-auto flex w-full min-w-0 max-w-7xl flex-col items-stretch gap-8 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <div className="w-full min-w-0 max-w-full flex-1 slide-up">
          <div className="mb-4 inline-flex max-w-full items-center gap-2.5 rounded-full border border-white/70 bg-white/55 px-4 py-2 text-xs font-bold text-pgreen shadow-lg backdrop-blur-md">
            <div className="h-3.5 w-3.5 shrink-0 animate-pulse rounded-full bg-pgreen" />
            <span className="truncate">🏆 {t('home.badge')}</span>
          </div>

          <h1 className="mb-4 max-w-full overflow-visible font-display text-[2rem] font-black leading-[1.22] text-dblue drop-shadow-lg sm:text-5xl md:text-6xl lg:mb-6 lg:text-7xl xl:text-8xl" style={{ letterSpacing: "0.01em" }}>
            <span className="inline-block max-w-full break-words pb-2">{t('home.headline1')}</span>
            <br />
            <span
              className="inline-block max-w-full whitespace-normal bg-gradient-to-r from-pgreen via-fgreen to-tblue bg-clip-text pb-3 text-transparent animate-gradient"
              style={{ backgroundSize: '200% 200%', WebkitBoxDecorationBreak: 'clone', boxDecorationBreak: 'clone' }}
            >
              {t('home.headline2')}
            </span>
          </h1>

          <p className="mb-6 w-full max-w-full text-base font-light leading-relaxed text-gray-700 lg:mb-8 lg:max-w-2xl lg:text-xl">
            {t('home.sub')}
          </p>

          <div className="mb-4 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-start">
            <Link
              href="/campaigns/create"
              data-btn-type="gradient"
              className="tap-target group flex items-center justify-center gap-2 rounded-2xl gradient-green px-6 py-3 text-base font-bold transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-green-400/40"
              style={{ color: "var(--app-btn-gradient-active-fg, var(--app-btn-gradient-fg, #ffffff))" }}
            >
              <Rocket className="w-5 h-5 group-hover:scale-110 transition" />
              <span>{t('home.ctaStart')}</span>
            </Link>
            <Link
              href="/campaigns"
              className="tap-target btn-outline flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-base font-bold transition-all duration-300 hover:shadow-lg"
            >
              <Compass className="w-5 h-5" />
              <span>{t('home.ctaExplore')}</span>
            </Link>
          </div>

          <div className="flex flex-col items-start gap-3 text-sm sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-pgreen to-fgreen border-2 border-white flex items-center justify-center text-white text-xs font-bold">N</div>
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-tblue to-dblue border-2 border-white flex items-center justify-center text-white text-xs font-bold">T</div>
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-ebrown to-amber-600 border-2 border-white flex items-center justify-center text-white text-xs font-bold">L</div>
              </div>
              <span className="text-base text-gray-600 font-semibold">
                {t('home.backers', { n: backers })}
              </span>
            </div>
            <span className="hidden text-gray-400 sm:inline">•</span>
            <span className="text-base text-gray-600">
              <span className="font-bold text-pgreen">{success}</span>{' '}
              {t('home.successSuffix')}
            </span>
          </div>
        </div>

        <div className="flex w-full max-w-xs shrink-0 justify-center lg:ml-auto lg:w-80 lg:max-w-none lg:justify-end">
          <div className="relative h-72 w-full lg:h-80">
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-pgreen/8 to-tblue/8 blur-3xl opacity-70 dark:opacity-40" />
            <HeroVisualCard
              mode={visual?.mode ?? "current"}
              heroMark={visual?.heroMark ?? "leaf"}
              intervalSec={visual?.intervalSec ?? 5}
              slides={visual?.slides ?? []}
              seedTitle={t("home.seedTitle")}
              seedSub={t("home.seedSub")}
              helpingLabel={t("home.helping", { n: backers })}
              recentSupport={t("home.recentSupport")}
              recentAmount={t("home.recentAmount")}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
