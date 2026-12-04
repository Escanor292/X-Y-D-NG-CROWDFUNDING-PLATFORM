'use client';

import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n';

interface PlatformStats {
  totalFunds: string;
  totalFundsRaw: number;
  successfulCampaigns: number;
  activeCampaigns: number;
  totalBackers: number;
}

export default function StatsSection({ initial = null }: { initial?: PlatformStats | null }) {
  const { t, locale } = useI18n();
  const nf = locale === 'en' ? 'en-US' : 'vi-VN';
  const [data, setData] = useState<PlatformStats | null>(initial);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (initial) return;
    let isMounted = true;
    const abortController = new AbortController();

    async function fetchStats() {
      try {
        const response = await fetch('/api/stats', {
          signal: abortController.signal,
          cache: 'no-store',
        });

        if (!response.ok) throw new Error('Failed to fetch stats');

        const json: PlatformStats = await response.json();
        if (isMounted) {
          setData(json);
          setFailed(false);
        }
      } catch (error: any) {
        if (error.name === 'AbortError') return;
        console.error('Error fetching stats:', error);
        if (isMounted) setFailed(true);
      }
    }

    fetchStats();

    return () => {
      isMounted = false;
      abortController.abort();
    };
  }, [initial]);

  const cards = [
    {
      value: data?.totalFunds ?? '...',
      label: t('stats.funds'),
      trend: data ? t('stats.activeTrend', { n: data.activeCampaigns }) : failed ? t('stats.failed') : t('stats.loading'),
      colorClass: 'text-pgreen',
      bgClass: 'from-pgreen/5',
    },
    {
      value: data ? data.successfulCampaigns.toLocaleString(nf) : '...',
      label: t('stats.success'),
      trend: data ? t('stats.doneTrend') : failed ? t('stats.failed') : t('stats.loading'),
      colorClass: 'text-tblue',
      bgClass: 'from-tblue/5',
    },
    {
      value: data ? data.totalBackers.toLocaleString(nf) : '...',
      label: t('stats.backers'),
      trend: data ? t('stats.growTrend') : failed ? t('stats.failed') : t('stats.loading'),
      colorClass: 'text-dblue',
      bgClass: 'from-dblue/5',
    },
  ];

  return (
    <section className="page-gutter-x relative bg-cream py-16 sm:py-20">
      <div className="mx-auto max-w-page">
        <div className="mb-10 text-center sm:mb-14">
          <h2 className="mb-3 font-display text-3xl font-bold text-dblue sm:text-4xl">
            {t('stats.title')}
          </h2>
          <p className="text-gray-500 max-w-xl mx-auto">
            {t('stats.sub')}
          </p>
        </div>

        <div className="card-rail sm:grid sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {cards.map((stat, index) => (
            <div
              key={`${stat.label}-${index}`}
              className="stat-card glass relative overflow-hidden rounded-3xl p-6 text-center card-hover group sm:p-8"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${stat.bgClass} to-transparent opacity-0 group-hover:opacity-100 transition duration-500`} />
              <div className="relative z-10">
                <div className={`mb-2 font-display text-3xl font-extrabold sm:text-4xl ${stat.colorClass}`}>
                  {stat.value}
                </div>
                <div className="text-sm text-gray-500 font-medium">{stat.label}</div>
                <div className="text-xs text-fgreen mt-2">{stat.trend}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
