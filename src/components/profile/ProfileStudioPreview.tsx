'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  getOrderedTabSectionsFor,
  getPreferredProfileTabFor,
  getProfileThemeStyle,
  isLayoutSectionVisible,
  PROFILE_TAB_LABELS,
  resolveProfileTheme,
  type ProfileAudience,
  type ProfileCustomizationConfig,
  type ProfileTabSectionId,
} from '@/lib/profile-customization';
import { getFontCSSVariables } from '@/lib/fonts/registry';
import { useBrandName } from '@/i18n';

type PreviewMode = 'desktop' | 'mobile';

const TAB_COUNTS: Record<ProfileTabSectionId, string> = {
  projects: '3',
  campaigns: '6',
  products: '8',
  blog: '5',
  pledges: '4',
  badges: '',
};

const CARD_SAMPLES: Record<ProfileTabSectionId, [string, string]> = {
  projects: ['Green project', 'Community garden'],
  campaigns: ['Scholarship fundraiser', 'Summer campaign'],
  products: ['Special edition', 'Thank-you gift'],
  blog: ['This week\'s journal', 'Kind story'],
  pledges: ['Support project A', 'Support campaign B'],
  badges: ['Pioneer badge', 'Companion badge'],
};

function PreviewHeader({ mode }: { mode: PreviewMode }) {
  const brandName = useBrandName();
  return (
    <div
      className="flex items-center justify-between gap-2 border-b px-3 py-2"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--profile-primary) 8%, var(--profile-surface) 92%)',
        borderColor: 'color-mix(in srgb, var(--profile-primary) 18%, transparent)',
        fontFamily: 'var(--profile-font)',
      }}
    >
      <div className="flex items-center gap-2">
        <div className="h-6 w-6 rounded-md" style={{ background: 'var(--profile-gradient)' }} />
        <span className="text-[0.6875rem] font-black" style={{ color: 'var(--profile-text)', fontFamily: 'var(--profile-font-display)' }}>{brandName}</span>
      </div>
      {mode === 'desktop' && (
        <div className="flex min-w-0 flex-1 justify-center gap-3 text-[0.625rem] font-semibold" style={{ color: 'var(--profile-muted)' }}>
          <span>Home</span>
          <span>About</span>
          <span>Explore</span>
          <span>Blog</span>
        </div>
      )}
      <span
        className="shrink-0 rounded-full px-2.5 py-1 text-[0.625rem] font-bold"
        style={{ background: 'var(--profile-gradient)', color: 'var(--profile-contrast)' }}
      >
        Start a campaign
      </span>
    </div>
  );
}

function PreviewFooter() {
  const brandName = useBrandName();
  return (
    <div className="px-3 py-3 text-[0.625rem]" style={{ background: 'var(--profile-primary)', color: 'var(--profile-contrast)', fontFamily: 'var(--profile-font)' }}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-black" style={{ fontFamily: 'var(--profile-font-display)' }}>{brandName}</span>
        <span className="opacity-70">Campaigns · About · Lookup</span>
      </div>
      <div
        className="mt-2 border-t pt-2 text-center opacity-50"
        style={{ borderColor: 'color-mix(in srgb, var(--profile-contrast) 22%, transparent)' }}
      >
        © {brandName}
      </div>
    </div>
  );
}

export default function ProfileStudioPreview({
  config,
  mode,
  audience = 'guest',
  appearance = 'light',
}: {
  config: ProfileCustomizationConfig;
  mode: PreviewMode;
  audience?: ProfileAudience;
  appearance?: 'light' | 'dark';
}) {
  const tabs = useMemo(
    () =>
      getOrderedTabSectionsFor(config, audience).filter((item) =>
        isLayoutSectionVisible(config, item.id, audience),
      ),
    [config, audience],
  );
  const preferred = getPreferredProfileTabFor(config, audience);
  const [activeTab, setActiveTab] = useState<ProfileTabSectionId>(preferred);
  useEffect(() => {
    setActiveTab(preferred);
  }, [preferred]);
  const currentTab = tabs.some((item) => item.id === activeTab) ? activeTab : preferred;
  const title = currentTab ? PROFILE_TAB_LABELS[currentTab] : 'Content';
  const samples = currentTab ? CARD_SAMPLES[currentTab] : CARD_SAMPLES.blog;
  const heroHeight = config.theme.heroStyle === 'minimal' ? '2.5rem' : config.theme.heroStyle === 'gradient' ? '5rem' : '7rem';
  const activeTheme = resolveProfileTheme(config, appearance);
  const themeStyle = {
    ...getProfileThemeStyle(config, appearance),
    '--profile-shell-primary': activeTheme.primary,
    '--profile-shell-secondary': activeTheme.secondary,
    '--profile-shell-background': activeTheme.background,
    '--profile-shell-surface': activeTheme.surface,
    '--profile-shell-text': activeTheme.text,
    '--profile-shell-muted': activeTheme.muted,
    transition: config.theme.reducedMotion ? 'none' : undefined,
  } as React.CSSProperties;

  return (
    <div
      className={`overflow-hidden bg-[var(--profile-background)] text-[var(--profile-text)] ${getFontCSSVariables()} ${mode === 'mobile' ? 'mx-auto max-w-[360px]' : 'w-full'}`}
      style={{
        ...themeStyle,
        borderRadius: 'var(--profile-shell-radius)',
        fontFamily: 'var(--profile-font)',
        boxShadow: 'var(--profile-card-shadow)',
        border: 'var(--profile-card-border)',
      }}
    >
      <PreviewHeader mode={mode} />

      <div className="overflow-hidden bg-[var(--profile-surface)]">
        {isLayoutSectionVisible(config, 'hero', audience) && (
          <div
            className="relative"
            style={{
              height: heroHeight,
              background: config.theme.heroStyle === 'minimal' ? 'var(--profile-primary)' : 'var(--profile-gradient)',
            }}
          >
            <div
              className="absolute -bottom-6 left-4 h-12 w-12 border-4 border-[var(--profile-surface)]"
              style={{ background: 'var(--profile-primary)', borderRadius: config.theme.radius === 'pill' ? '999px' : '1rem' }}
            />
          </div>
        )}
        <div className="px-4 pb-4" style={{ paddingTop: isLayoutSectionVisible(config, 'hero', audience) ? '2rem' : '1rem' }}>
          <div className="text-base font-black" style={{ color: 'var(--profile-text)', fontFamily: 'var(--profile-font-display)' }}>
            Display name
          </div>
          {isLayoutSectionVisible(config, 'about', audience) && (
            <div
              className="mt-3 text-[0.6875rem] leading-relaxed"
              style={{
                color: 'var(--profile-muted)',
                background: 'var(--profile-background)',
                borderRadius: 'var(--profile-card-radius)',
                padding: 'var(--profile-pad)',
              }}
            >
              Introduce yourself in a {config.theme.fontPreset === 'serif' ? 'elegant' : config.theme.fontPreset === 'friendly' ? 'friendly' : 'modern'} font.
            </div>
          )}
        </div>
      </div>

      {tabs.length > 0 && (
        <div className="px-3 pt-3">
          <div
            className="flex flex-wrap bg-[var(--profile-surface)]"
            style={{
              borderRadius: 'var(--profile-card-radius)',
              border: 'var(--profile-card-border)',
              boxShadow: config.theme.cardStyle === 'elevated' ? 'var(--profile-card-shadow)' : 'none',
              gap: 'var(--profile-gap)',
              padding: 'var(--profile-pad)',
            }}
          >
            {tabs.map((tab) => {
              const isActive = tab.id === currentTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className="px-4 py-2 text-[0.6875rem] font-bold"
                  style={{
                    borderRadius: 'var(--profile-radius)',
                    fontFamily: 'var(--profile-font)',
                    ...(isActive
                      ? { background: 'var(--profile-primary)', color: 'var(--profile-contrast)' }
                      : { color: 'var(--profile-muted)', border: '1px solid color-mix(in srgb, var(--profile-primary) 18%, transparent)', background: 'var(--profile-surface)' }),
                  }}
                >
                  {PROFILE_TAB_LABELS[tab.id]}
                  {TAB_COUNTS[tab.id] ? ` (${TAB_COUNTS[tab.id]})` : ''}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ padding: 'var(--profile-pad)' }}>
        <div
          className="bg-[var(--profile-surface)]"
          style={{
            borderRadius: 'var(--profile-card-radius)',
            border: 'var(--profile-card-border)',
            boxShadow: 'var(--profile-card-shadow)',
            padding: 'var(--profile-pad)',
          }}
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="text-sm font-black" style={{ fontFamily: 'var(--profile-font-display)' }}>{title} created</div>
            <span className="px-3 py-1 text-[0.625rem] font-bold" style={{ background: 'var(--profile-primary)', color: 'var(--profile-contrast)', borderRadius: 'var(--profile-radius)' }}>
              + Create
            </span>
          </div>
          <div className={`grid ${mode === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'}`} style={{ gap: 'var(--profile-gap)' }}>
            {samples.map((label) => (
              <div
                key={label}
                className="bg-[var(--profile-background)]"
                style={{
                  borderRadius: 'var(--profile-card-radius)',
                  border: config.theme.cardStyle === 'bordered' ? 'var(--profile-card-border)' : '0px solid transparent',
                  boxShadow: config.theme.cardStyle === 'elevated' ? 'var(--profile-card-shadow)' : 'none',
                  padding: 'var(--profile-pad)',
                }}
              >
                <div className="mb-2 text-[0.6875rem] font-black" style={{ color: 'var(--profile-primary)', fontFamily: 'var(--profile-font-display)' }}>
                  {label}
                </div>
                <div className="text-[0.625rem] leading-relaxed" style={{ color: 'var(--profile-muted)' }}>
                  Sample content so you can check the font, secondary text color, and density.
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--profile-surface)]">
                  <div className="h-full w-2/3 rounded-full" style={{ background: 'var(--profile-primary)' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <PreviewFooter />
    </div>
  );
}
