"use client";

import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "next-themes";
import { LocaleProvider } from "@/i18n";
import SurfaceEnglish from "@/components/i18n/SurfaceEnglish";
import { THEME_STORAGE_KEY } from "@/lib/preferences";
import ThemeColorMeta from "@/components/layout/ThemeColorMeta";

export function Providers({
  children,
  brandName,
}: {
  children: React.ReactNode;
  brandName?: string;
}) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
      storageKey={THEME_STORAGE_KEY}
    >
      <LocaleProvider brandName={brandName}>
        <SurfaceEnglish />
        <SessionProvider>
          <ThemeColorMeta />
          {children}
        </SessionProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
