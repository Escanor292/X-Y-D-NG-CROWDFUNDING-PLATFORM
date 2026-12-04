"use client";

import { useEffect } from "react";
import { resolveFontVar, type TypographyConfig } from "@/lib/typography-shared";

/**
 * Client-side fallback that forces the active typography config onto the document.
 * Ensures the live site updates even if the server-rendered style tag is stale
 * or overridden by layered CSS.
 */
export function TypographyApplier({ config }: { config: TypographyConfig }) {
  useEffect(() => {
    const root = document.documentElement;
    const displayVar = resolveFontVar(config.headingFont, "heading");
    const bodyVar = resolveFontVar(config.bodyFont, "body");

    root.style.setProperty("--app-font-display", displayVar);
    root.style.setProperty("--app-font-body", bodyVar);
    root.style.setProperty("--app-font-scale", String(config.fontScale));
    root.style.setProperty("--app-line-height", String(config.lineHeight));
    root.style.fontSize = `calc(${config.fontScale} * 16px)`;

    document.body.style.fontFamily =
      "var(--app-font-body), var(--font-source-sans), system-ui, sans-serif";
    document.body.style.lineHeight = String(config.lineHeight);
  }, [config]);

  return null;
}
