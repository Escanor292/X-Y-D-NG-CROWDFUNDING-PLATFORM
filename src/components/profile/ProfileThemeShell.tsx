'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  DEFAULT_PROFILE_CUSTOMIZATION,
  getProfileThemeStyle,
  normalizeProfileCustomization,
  resolveProfileTheme,
  type ProfileCustomizationConfig,
} from '@/lib/profile-customization';
import { getFontCSSVariables } from '@/lib/fonts/registry';
import { isGoogleFontId, getGoogleFontEmbedUrl } from '@/lib/fonts/google-fonts';

function isUserProfileRoute(pathname: string) {
  const match = pathname.match(/^\/profile\/([^/]+)(?:\/|$)/);
  return Boolean(match && match[1] !== 'edit');
}

function getUserId(pathname: string) {
  return pathname.match(/^\/profile\/([^/]+)/)?.[1] ?? null;
}

export default function ProfileThemeShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { resolvedTheme } = useTheme();
  const [config, setConfig] = useState<ProfileCustomizationConfig>(DEFAULT_PROFILE_CUSTOMIZATION);
  const isProfile = isUserProfileRoute(pathname);
  const userId = isProfile ? getUserId(pathname) : null;
  const mode = resolvedTheme === 'dark' ? 'dark' : 'light';

  useEffect(() => {
    if (!userId) {
      setConfig(DEFAULT_PROFILE_CUSTOMIZATION);
      return;
    }

    let cancelled = false;
    fetch(`/api/profile/customization/public/${encodeURIComponent(userId)}`, { cache: 'no-store' })
      .then(async (response) => response.ok ? response.json() : null)
      .then((body) => {
        if (cancelled || !body?.config) return;
        setConfig(normalizeProfileCustomization({
          ...DEFAULT_PROFILE_CUSTOMIZATION,
          preset: body.config.preset ?? DEFAULT_PROFILE_CUSTOMIZATION.preset,
          theme: { ...DEFAULT_PROFILE_CUSTOMIZATION.theme, ...body.config.theme },
          themeDark: body.config.themeDark,
        }));
      })
      .catch(() => {
        if (!cancelled) setConfig(DEFAULT_PROFILE_CUSTOMIZATION);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const active = resolveProfileTheme(config, mode);
  const profileStyle = isProfile ? getProfileThemeStyle(config, mode) : {};
  const shellStyle = isProfile
    ? {
      ...profileStyle,
      '--profile-shell-primary': active.primary,
      '--profile-shell-secondary': active.secondary,
      '--profile-shell-background': active.background,
      '--profile-shell-surface': active.surface,
      '--profile-shell-text': active.text,
      '--profile-shell-muted': active.muted,
    }
    : {};

  useEffect(() => {
    const root = document.documentElement;
    if (!isProfile) {
      root.classList.remove('profile-chrome');
      return;
    }
    const vars = shellStyle as Record<string, string | number | undefined>;
    const previous: Array<[string, string]> = [];
    for (const [key, value] of Object.entries(vars)) {
      if (!key.startsWith('--') || value == null || value === '') continue;
      previous.push([key, root.style.getPropertyValue(key)]);
      root.style.setProperty(key, String(value));
    }
    root.classList.add('profile-chrome');
    return () => {
      root.classList.remove('profile-chrome');
      for (const [key, value] of previous) {
        if (value) root.style.setProperty(key, value);
        else root.style.removeProperty(key);
      }
    };
  }, [isProfile, config, mode]);

  return (
    <div
      className={isProfile ? `${getFontCSSVariables()} profile-theme-shell` : ''}
      style={{ ...(shellStyle as React.CSSProperties), fontFamily: isProfile ? 'var(--profile-font)' : undefined }}
    >
      {isProfile && (
        <>
          {active.fontId && isGoogleFontId(active.fontId) && (
            <link rel="stylesheet" href={getGoogleFontEmbedUrl(active.fontId)} />
          )}
          {active.fontHeadingId && isGoogleFontId(active.fontHeadingId) && active.fontHeadingId !== active.fontId && (
            <link rel="stylesheet" href={getGoogleFontEmbedUrl(active.fontHeadingId)} />
          )}
          <style dangerouslySetInnerHTML={{ __html: `
            .profile-theme-shell h1,
            .profile-theme-shell h2,
            .profile-theme-shell h3,
            .profile-theme-shell h4,
            .profile-theme-shell h5,
            .profile-theme-shell h6,
            .profile-theme-shell .font-display {
              font-family: var(--profile-font-display, inherit);
            }
          `}} />
        </>
      )}
      {children}
    </div>
  );
}
