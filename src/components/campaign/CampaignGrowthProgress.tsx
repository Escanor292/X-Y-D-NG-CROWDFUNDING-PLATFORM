'use client';

import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { SeedlingTree, GrowingTree, MatureTree, FruitingTree } from './TreeStages';
import { useI18n, type MessageKey } from '@/i18n';

interface CampaignGrowthProgressProps {
  currentAmount: number;
  goalAmount: number;
  showTree?: boolean;
  showAnimatedHead?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'compact';
  className?: string;
}

type Size = 'sm' | 'md' | 'lg';
type Variant = 'default' | 'compact';
type StageId = 'seedling' | 'growing' | 'mature' | 'fruiting';
type TreeComponent = React.ComponentType<{ className?: string }>;

type StageMeta = {
  id: StageId;
  label: string;
  textColor: string;
  fillGradient: string;
  glowGradient: string;
  orbGradient: string;
  orbGlow: string;
  Tree: TreeComponent;
};

type SizeConfig = {
  cardPadding: string;
  amountClass: string;
  percentClass: string;
  labelClass: string;
  targetClass: string;
  barHeight: string;
  orbSize: string;
  treeZoneWidth: string;
  treeWrapHeight: string;
  treeSize: string;
  infoMaxWidth: string;
};

const STAGE_LABEL: Record<StageId, MessageKey> = {
  seedling: 'progress.seedling',
  growing: 'progress.growing',
  mature: 'progress.mature',
  fruiting: 'progress.fruiting',
};

function formatRaised(value: number, locale: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '0';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    const unit = abs >= 1_000_000_000 ? 1_000_000_000 : 1_000_000;
    const n = abs / unit;
    const digits = n >= 100 ? 0 : 1;
    const text = n.toFixed(digits).replace(/\.0$/, '').replace('.', locale === 'en' ? '.' : ',');
    const suffix = unit === 1_000_000_000
      ? (locale === 'en' ? 'B ₫' : ' tỷ')
      : (locale === 'en' ? 'M ₫' : ' triệu');
    return `${sign}${text}${suffix}`;
  }
  return new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const STAGES: Record<StageId, StageMeta> = {
  seedling: {
    id: 'seedling',
    label: 'Seed of hope',
    textColor: 'text-emerald-600',
    fillGradient: 'from-emerald-400 via-green-500 to-emerald-600',
    glowGradient: 'from-emerald-300/0 via-emerald-400/20 to-green-500/0',
    orbGradient: 'from-white via-emerald-50 to-emerald-100',
    orbGlow: 'shadow-[0_0_30px_rgba(52,211,153,0.35)]',
    Tree: SeedlingTree,
  },
  growing: {
    id: 'growing',
    label: 'Growing',
    textColor: 'text-green-600',
    fillGradient: 'from-emerald-400 via-green-500 to-lime-500',
    glowGradient: 'from-emerald-300/0 via-green-400/22 to-lime-400/0',
    orbGradient: 'from-white via-green-50 to-lime-100',
    orbGlow: 'shadow-[0_0_34px_rgba(74,222,128,0.36)]',
    Tree: GrowingTree,
  },
  mature: {
    id: 'mature',
    label: 'Almost fruiting',
    textColor: 'text-emerald-700',
    fillGradient: 'from-emerald-500 via-green-500 to-lime-400',
    glowGradient: 'from-emerald-300/0 via-lime-300/24 to-lime-200/0',
    orbGradient: 'from-white via-lime-50 to-emerald-100',
    orbGlow: 'shadow-[0_0_36px_rgba(132,204,22,0.34)]',
    Tree: MatureTree,
  },
  fruiting: {
    id: 'fruiting',
    label: 'Fruiting',
    textColor: 'text-emerald-700',
    fillGradient: 'from-emerald-500 via-lime-500 to-amber-400',
    glowGradient: 'from-emerald-300/0 via-amber-300/24 to-yellow-200/0',
    orbGradient: 'from-white via-amber-50 to-yellow-100',
    orbGlow: 'shadow-[0_0_40px_rgba(250,204,21,0.36)]',
    Tree: FruitingTree,
  },
};

const SIZE_MAP: Record<Size, SizeConfig> = {
  sm: {
    cardPadding: 'px-5 py-4',
    amountClass: 'text-base',
    percentClass: 'text-base',
    labelClass: 'text-[0.5625rem]',
    targetClass: 'text-xs',
    barHeight: 'h-2',
    orbSize: 'w-2.5 h-2.5',
    treeZoneWidth: 'w-8',
    treeWrapHeight: 'h-14',
    treeSize: 'w-8 h-11',
    infoMaxWidth: 'max-w-[80px]',
  },
  md: {
    cardPadding: 'px-6 py-5',
    amountClass: 'text-xl',
    percentClass: 'text-xl',
    labelClass: 'text-[0.5625rem]',
    targetClass: 'text-sm',
    barHeight: 'h-2.5',
    orbSize: 'w-3 h-3',
    treeZoneWidth: 'w-10',
    treeWrapHeight: 'h-16',
    treeSize: 'w-10 h-14',
    infoMaxWidth: 'max-w-[100px]',
  },
  lg: {
    cardPadding: 'px-8 py-6',
    amountClass: 'text-2xl',
    percentClass: 'text-2xl',
    labelClass: 'text-[0.625rem]',
    targetClass: 'text-base',
    barHeight: 'h-3',
    orbSize: 'w-3.5 h-3.5',
    treeZoneWidth: 'w-12',
    treeWrapHeight: 'h-20',
    treeSize: 'w-12 h-17',
    infoMaxWidth: 'max-w-[120px]',
  },
};

function getStage(rawProgress: number): StageMeta {
  if (rawProgress >= 100) return STAGES.fruiting;
  if (rawProgress >= 66) return STAGES.mature;
  if (rawProgress >= 33) return STAGES.growing;
  return STAGES.seedling;
}

function TreeZone({
  stage,
  size,
  reducedMotion,
  sizeVariant,
}: {
  stage: StageMeta;
  size: SizeConfig;
  reducedMotion: boolean;
  sizeVariant: Size;
}) {
  const Tree = stage.Tree;
  const bottomClass = sizeVariant === 'lg' ? 'bottom-3' : 'bottom-1';

  return (
    <div className={`${size.treeZoneWidth} flex shrink-0 items-end justify-start`}>
      <div className={`relative ${size.treeWrapHeight} w-full`}>
        <motion.div
          className={`absolute ${bottomClass} left-0`}
          animate={
            reducedMotion
              ? undefined
              : {
                y: [0, -1.5, 0],
                rotate: [0, -0.4, 0.4, 0],
              }
          }
          transition={{
            duration: 3.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <Tree className={`${size.treeSize} drop-shadow-sm`} />
        </motion.div>
      </div>
    </div>
  );
}

function ProgressHead({ reducedMotion }: { stage: StageMeta; size: SizeConfig; completed: boolean; reducedMotion: boolean; }) {
  return (
    <span
      className={`absolute right-0.5 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-white ${reducedMotion ? "" : "animate-pulse"}`}
    />
  );
}

function CompactProgress({
  currentAmount,
  visualProgress,
  rawProgress,
  stage,
  size,
  showAnimatedHead,
  reducedMotion,
  className,
  locale,
}: {
  currentAmount: number;
  visualProgress: number;
  rawProgress: number;
  stage: StageMeta;
  size: SizeConfig;
  showAnimatedHead: boolean;
  reducedMotion: boolean;
  className: string;
  locale: string;
}) {
  const formatProgress = (progress: number) => {
    if (!Number.isFinite(progress)) return "0%";
    if (progress >= 1000) return `${(progress / 1000).toFixed(1)}K%`;
    return `${progress.toFixed(0)}%`;
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-bold text-slate-700">{formatRaised(currentAmount, locale)}</div>
        <div className={`text-sm font-black ${stage.textColor}`}>{formatProgress(rawProgress)}</div>
      </div>

      <div className="relative overflow-hidden rounded-full">
        <div className={`relative isolate w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100 ${size.barHeight}`}>
          <motion.div
            initial={false}
            animate={{ width: `${visualProgress}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className={`relative h-full rounded-full bg-gradient-to-r ${stage.fillGradient} overflow-hidden`}
          >
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-full bg-[linear-gradient(180deg,rgba(255,255,255,0.28),transparent_55%)]" />

            {showAnimatedHead && visualProgress > 0 && (
              <ProgressHead
                stage={stage}
                size={size}
                completed={rawProgress >= 100}
                reducedMotion={reducedMotion}
              />
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export const CampaignGrowthProgress: React.FC<CampaignGrowthProgressProps> = ({
  currentAmount,
  goalAmount,
  showTree = true,
  showAnimatedHead = true,
  size = 'md',
  variant = 'default',
  className = '',
}) => {
  const reducedMotion = Boolean(useReducedMotion());
  const { t, locale } = useI18n();
  const sizeConfig = SIZE_MAP[size];
  const money = (value: number) => formatRaised(value, locale);
  const fullMoney = (value: number) => new Intl.NumberFormat(locale === "en" ? "en-US" : "vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

  const rawProgress = useMemo(() => {
    const raised = Number(currentAmount);
    const goal = Number(goalAmount);
    if (!Number.isFinite(raised) || !Number.isFinite(goal) || goal <= 0) return 0;
    return (raised / goal) * 100;
  }, [currentAmount, goalAmount]);

  const visualProgress = clamp(rawProgress, 0, 100);
  const stage = getStage(rawProgress);

  if (variant === 'compact') {
    return (
      <CompactProgress
        currentAmount={currentAmount}
        visualProgress={visualProgress}
        rawProgress={rawProgress}
        stage={stage}
        size={sizeConfig}
        showAnimatedHead={showAnimatedHead}
        reducedMotion={reducedMotion}
        locale={locale}
        className={className}
      />
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm dark:border-white/10 ${sizeConfig.cardPadding} ${className}`}
    >
      {/* 2-column layout: left stats & bar | right tree illustration */}
      <div className="flex items-stretch justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          {/* Row 1: Amount & Percent (wraps cleanly on narrow cards without overlapping) */}
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
            <div className="min-w-0">
              <div
                className={`${sizeConfig.amountClass} font-bold leading-tight text-slate-900 whitespace-nowrap tabular-nums`}
                title={fullMoney(currentAmount)}
              >
                {money(currentAmount)}
              </div>
              <div
                className={`${sizeConfig.labelClass} mt-1 font-semibold uppercase tracking-wider text-slate-400`}
              >
                {t("progress.raised")}
              </div>
            </div>

            <div className="shrink-0 text-right">
              <div
                className={`${sizeConfig.percentClass} font-bold leading-tight whitespace-nowrap tabular-nums ${stage.textColor}`}
              >
                {rawProgress >= 1000 ? `${(rawProgress / 1000).toFixed(1)}K%` : `${rawProgress.toFixed(1)}%`}
              </div>
              <div
                className={`${sizeConfig.labelClass} mt-1 whitespace-nowrap font-semibold uppercase tracking-wide ${stage.textColor}`}
              >
                {t(STAGE_LABEL[stage.id])}
              </div>
            </div>
          </div>

          {/* Row 2: Progress bar */}
          <div className="mt-2 overflow-hidden">
            <div className="relative overflow-hidden rounded-full">
              <div
                className={`relative w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100 ${sizeConfig.barHeight}`}
              >
                <motion.div
                  initial={false}
                  animate={{ width: `${visualProgress}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className={`relative h-full overflow-hidden rounded-full bg-gradient-to-r ${stage.fillGradient}`}
                >
                  <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-full bg-[linear-gradient(180deg,rgba(255,255,255,0.28),transparent_55%)]" />

                  {showAnimatedHead && visualProgress > 0 && (
                    <ProgressHead
                      stage={stage}
                      size={sizeConfig}
                      completed={rawProgress >= 100}
                      reducedMotion={reducedMotion}
                    />
                  )}
                </motion.div>
              </div>
            </div>
          </div>

          {/* Row 3: Footer - Target label & amount */}
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <div
              className={`${sizeConfig.labelClass} font-semibold uppercase tracking-wider text-slate-400`}
            >
              {t("progress.goal")}
            </div>
            <div className={`${sizeConfig.targetClass} whitespace-nowrap font-semibold tabular-nums text-slate-600`} title={fullMoney(goalAmount)}>
              {money(goalAmount)}
            </div>
          </div>
        </div>

        {/* Tree zone */}
        <div className="flex shrink-0 items-end justify-start">
          {showTree ? (
            <TreeZone stage={stage} size={sizeConfig} reducedMotion={reducedMotion} sizeVariant={size} />
          ) : (
            <div className={sizeConfig.treeZoneWidth} />
          )}
        </div>
      </div>
    </div>
  );
};

export default CampaignGrowthProgress;
