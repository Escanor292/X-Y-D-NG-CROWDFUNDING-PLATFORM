/**
 * Color Design System Shared (Client-Safe)
 * -----------------------------------------------------------------------------
 * Types, constants, presets, and pure functions for platform color themes.
 * Can be safely imported in both client and server components.
 */

import { z } from "zod";

// =============================================================================
// Types
// =============================================================================

export interface ThemePalette {
    // Core Brand Colors
    primary: string;           // Primary button, CTA, active link (often blue-600 or pgreen)
    primaryHover: string;      // Hover state of the primary button
    primaryForeground: string; // Text/icon on primary (usually #ffffff)
    secondary: string;         // Secondary color, badges, secondary tags
    accent: string;            // Accent, highlight, and effects
    flat: string;              // Versatile solid color — one flat color, no gradient

    // Platform Identity Tokens (Tu Te Fund Signature Colors)
    pgreen: string;            // Brand green (#2E8B57)
    fgreen: string;            // Light green accent (#6BCB77)
    tblue: string;             // Sapphire blue (#2F80ED)
    dblue: string;             // Deep navy (#1F4E79)

    // Structural Surface & Text Tokens
    background: string;        // Page background (--background)
    surface: string;           // Card, modal, and dropdown background (--surface)
    surfaceHover: string;      // Card background on hover
    foreground: string;        // Primary text (--foreground / --ink)
    muted: string;             // Secondary text, captions, placeholders (--muted)
    border: string;            // Borders and dividers (--line / --border)

    // Optional Fine-Grained Overrides for Button Variants, Badges & Inputs
    gradientFrom?: string;        // Gradient button start color (fallback: pgreen)
    gradientTo?: string;          // Gradient button end color (fallback: fgreen)
    gradientForeground?: string;  // Gradient button text color (fallback: auto-contrast)
    flatHover?: string;           // Solid button hover color (fallback: shaded flat)
    flatForeground?: string;      // Solid button text color (fallback: auto-contrast)
    secondaryHover?: string;      // Secondary button hover color (fallback: shaded secondary)
    secondaryForeground?: string; // Secondary button text color (fallback: auto-contrast)
    outlineBg?: string;           // Outline button background (fallback: surfaceHover / transparent)
    outlineText?: string;         // Outline button text color (fallback: foreground)
    outlineBorder?: string;       // Outline button border color (fallback: border)
    outlineHoverBg?: string;      // Outline button hover background (fallback: surfaceHover)
    badgeInfoBg?: string;         // Status/info badge bg ("In progress")
    badgeInfoText?: string;       // Status/info badge text
    badgeAccentBg?: string;       // Highlight badge bg ("Featured this week")
    badgeAccentText?: string;     // Highlight badge text
    badgeBrandBg?: string;        // Category/brand badge bg ("Ecology")
    badgeBrandText?: string;      // Category/brand badge text
    inputBg?: string;             // Sample / form input background
    inputBorder?: string;         // Input border
    inputText?: string;           // Input text color
    inputFocusRing?: string;      // Input focus ring color
}

export type ResolvedThemePalette = Required<ThemePalette>;

export const OPTIONAL_PALETTE_KEYS: Array<keyof Omit<ThemePalette, keyof BasePaletteKeys>> = [
    "gradientFrom",
    "gradientTo",
    "gradientForeground",
    "flatHover",
    "flatForeground",
    "secondaryHover",
    "secondaryForeground",
    "outlineBg",
    "outlineText",
    "outlineBorder",
    "outlineHoverBg",
    "badgeInfoBg",
    "badgeInfoText",
    "badgeAccentBg",
    "badgeAccentText",
    "badgeBrandBg",
    "badgeBrandText",
    "inputBg",
    "inputBorder",
    "inputText",
    "inputFocusRing",
];

type BasePaletteKeys = {
    primary: string;
    primaryHover: string;
    primaryForeground: string;
    secondary: string;
    accent: string;
    flat: string;
    pgreen: string;
    fgreen: string;
    tblue: string;
    dblue: string;
    background: string;
    surface: string;
    surfaceHover: string;
    foreground: string;
    muted: string;
    border: string;
};

export type ButtonMode = "gradient" | "solid";

export interface ColorConfig {
    presetId: string;
    buttonMode?: ButtonMode;
    light: ThemePalette;
    dark: ThemePalette;
}

export interface ColorRevision {
    id: string;
    name: string;
    config: ColorConfig;
    createdAt: string;
}

export interface ColorPreset {
    id: string;
    name: string;
    description: string;
    tags: string[];
    config: ColorConfig;
}

// =============================================================================
// Presets
// =============================================================================

export const DEFAULT_LIGHT_PALETTE: ThemePalette = {
    primary: "#2563eb",
    primaryHover: "#1d4ed8",
    primaryForeground: "#ffffff",
    secondary: "#6BCB77",
    accent: "#2F80ED",
    flat: "#2563eb",
    pgreen: "#2E8B57",
    fgreen: "#6BCB77",
    tblue: "#2F80ED",
    dblue: "#1F4E79",
    background: "#F8F7F2",
    surface: "#ffffff",
    surfaceHover: "#f1f5f9",
    foreground: "#091428",
    muted: "#5c6570",
    border: "#e7e2d4",
};

export const DEFAULT_DARK_PALETTE: ThemePalette = {
    primary: "#3b82f6",
    primaryHover: "#60a5fa",
    primaryForeground: "#ffffff",
    secondary: "#4ade80",
    accent: "#60a5fa",
    flat: "#2563eb",
    pgreen: "#38a169",
    fgreen: "#68d391",
    tblue: "#3182ce",
    dblue: "#90cdf4",
    background: "#091428",
    surface: "#0f1f38",
    surfaceHover: "#162a4a",
    foreground: "#f1f5f9",
    muted: "#94a3b8",
    border: "rgba(255, 255, 255, 0.12)",
};

export const DEFAULT_COLOR_CONFIG: ColorConfig = {
    presetId: "tute-original",
    buttonMode: "gradient",
    light: DEFAULT_LIGHT_PALETTE,
    dark: DEFAULT_DARK_PALETTE,
};

export const COLOR_PRESETS: ColorPreset[] = [
    {
        id: "tute-original",
        name: "Tu Te Original (Default)",
        description: "Tu Te Fund's signature traditional palette: warm cream, peace green, and deep sea blue.",
        tags: ["Original", "Warm", "Charity"],
        config: {
            presetId: "tute-original",
            light: {
                ...DEFAULT_LIGHT_PALETTE,
            },
            dark: {
                ...DEFAULT_DARK_PALETTE,
            },
        },
    },
    {
        id: "lac-hong",
        name: "Lac Hong (gold and green)",
        description: "From the school logo: blue #345AA4, gold #E1B442. Buttons shift from blue to gold.",
        tags: ["Lac Hong", "Gold", "Green"],
        config: {
            presetId: "lac-hong",
            light: {
                primary: "#345AA4",
                primaryHover: "#2A4B8C",
                primaryForeground: "#ffffff",
                secondary: "#E1B442",
                accent: "#921C42",
                flat: "#1B3268",
                pgreen: "#345AA4",
                fgreen: "#E1B442",
                tblue: "#2283C0",
                dblue: "#1B3268",
                background: "#F6F3EC",
                surface: "#ffffff",
                surfaceHover: "#F3EFE4",
                foreground: "#1A2744",
                muted: "#5C6578",
                border: "#E6E0D2",
            },
            dark: {
                primary: "#7C97D6",
                primaryHover: "#9BB0E2",
                primaryForeground: "#101826",
                secondary: "#E1B442",
                accent: "#E07A96",
                flat: "#E8C15A",
                pgreen: "#8AA6DE",
                fgreen: "#E1B442",
                tblue: "#4AA3D8",
                dblue: "#E4EAF6",
                background: "#101826",
                surface: "#18233A",
                surfaceHover: "#22304C",
                foreground: "#F4F1E8",
                muted: "#A8B0C0",
                border: "rgba(255, 255, 255, 0.12)",
            },
        },
    },
    {
        id: "emerald-vitality",
        name: "Bright Emerald (Emerald)",
        description: "A natural jade green for growth, the environment, and green farming projects.",
        tags: ["Ecology", "Fresh", "Environment"],
        config: {
            presetId: "emerald-vitality",
            light: {
                primary: "#059669",
                primaryHover: "#047857",
                primaryForeground: "#ffffff",
                secondary: "#10b981",
                accent: "#14b8a6",
                flat: "#047857",
                pgreen: "#059669",
                fgreen: "#34d399",
                tblue: "#0284c7",
                dblue: "#134e4a",
                background: "#f0fdf4",
                surface: "#ffffff",
                surfaceHover: "#e6f9ed",
                foreground: "#064e3b",
                muted: "#475569",
                border: "#d1fae5",
            },
            dark: {
                primary: "#10b981",
                primaryHover: "#34d399",
                primaryForeground: "#ffffff",
                secondary: "#34d399",
                accent: "#2dd4bf",
                flat: "#059669",
                pgreen: "#10b981",
                fgreen: "#6ee7b7",
                tblue: "#38bdf8",
                dblue: "#a7f3d0",
                background: "#062218",
                surface: "#0c3628",
                surfaceHover: "#124a38",
                foreground: "#ecfdf5",
                muted: "#94a3b8",
                border: "rgba(52, 211, 153, 0.2)",
            },
        },
    },
    {
        id: "ocean-sapphire",
        name: "Sapphire Ocean (Ocean)",
        description: "A premium tech blue that feels professional, transparent, and trustworthy.",
        tags: ["Technology", "Transparency", "Professional"],
        config: {
            presetId: "ocean-sapphire",
            light: {
                primary: "#0284c7",
                primaryHover: "#0369a1",
                primaryForeground: "#ffffff",
                secondary: "#38bdf8",
                accent: "#0ea5e9",
                flat: "#0369A1",
                pgreen: "#0891b2",
                fgreen: "#22d3ee",
                tblue: "#0284c7",
                dblue: "#0c4a6e",
                background: "#f0f9ff",
                surface: "#ffffff",
                surfaceHover: "#e0f2fe",
                foreground: "#082f49",
                muted: "#475569",
                border: "#bae6fd",
            },
            dark: {
                primary: "#38bdf8",
                primaryHover: "#7dd3fc",
                primaryForeground: "#0c4a6e",
                secondary: "#22d3ee",
                accent: "#67e8f9",
                flat: "#7DD3FC",
                pgreen: "#06b6d4",
                fgreen: "#67e8f9",
                tblue: "#38bdf8",
                dblue: "#bae6fd",
                background: "#081b29",
                surface: "#0f2f47",
                surfaceHover: "#164161",
                foreground: "#f0f9ff",
                muted: "#94a3b8",
                border: "rgba(56, 189, 248, 0.2)",
            },
        },
    },
    {
        id: "sunset-glow",
        name: "Warm Sunset (Sunset Warmth)",
        description: "Coral and warm earth tones that evoke compassion, a spirit of sharing, and community.",
        tags: ["Emotion", "Engagement", "Passion"],
        config: {
            presetId: "sunset-glow",
            light: {
                primary: "#ea580c",
                primaryHover: "#c2410c",
                primaryForeground: "#ffffff",
                secondary: "#f97316",
                accent: "#f59e0b",
                flat: "#C2410C",
                pgreen: "#d97706",
                fgreen: "#fbbf24",
                tblue: "#ea580c",
                dblue: "#7c2d12",
                background: "#fffaf5",
                surface: "#ffffff",
                surfaceHover: "#ffedd5",
                foreground: "#431407",
                muted: "#78716c",
                border: "#fed7aa",
            },
            dark: {
                primary: "#f97316",
                primaryHover: "#fb923c",
                primaryForeground: "#ffffff",
                secondary: "#fb923c",
                accent: "#fbbf24",
                flat: "#EA580C",
                pgreen: "#f59e0b",
                fgreen: "#fcd34d",
                tblue: "#fb923c",
                dblue: "#fed7aa",
                background: "#20120b",
                surface: "#351d13",
                surfaceHover: "#4a291b",
                foreground: "#fff7ed",
                muted: "#a8a29e",
                border: "rgba(249, 115, 22, 0.2)",
            },
        },
    },
    {
        id: "royal-violet",
        name: "Royal Purple & Art (Violet & Art)",
        description: "A mysterious amethyst purple for creative, publishing, book, digital art, and culture projects.",
        tags: ["Creative", "Arts", "Publishing"],
        config: {
            presetId: "royal-violet",
            light: {
                primary: "#7c3aed",
                primaryHover: "#6d28d9",
                primaryForeground: "#ffffff",
                secondary: "#a855f7",
                accent: "#c084fc",
                flat: "#6D28D9",
                pgreen: "#8b5cf6",
                fgreen: "#c084fc",
                tblue: "#6366f1",
                dblue: "#3b0764",
                background: "#faf5ff",
                surface: "#ffffff",
                surfaceHover: "#f3e8ff",
                foreground: "#2e1065",
                muted: "#64748b",
                border: "#e9d5ff",
            },
            dark: {
                primary: "#a855f7",
                primaryHover: "#c084fc",
                primaryForeground: "#ffffff",
                secondary: "#c084fc",
                accent: "#e879f9",
                flat: "#A855F7",
                pgreen: "#a78bfa",
                fgreen: "#ddd6fe",
                tblue: "#818cf8",
                dblue: "#f3e8ff",
                background: "#180b2a",
                surface: "#281345",
                surfaceHover: "#371b5e",
                foreground: "#faf5ff",
                muted: "#94a3b8",
                border: "rgba(168, 85, 247, 0.2)",
            },
        },
    },
    {
        id: "minimal-charcoal",
        name: "Minimal Charcoal (Minimal Slate)",
        description: "Elegant monochrome style, modern and premium, with sharp contrast that highlights the project image.",
        tags: ["Minimal", "Modern", "Monochrome"],
        config: {
            presetId: "minimal-charcoal",
            light: {
                primary: "#0f172a",
                primaryHover: "#1e293b",
                primaryForeground: "#ffffff",
                secondary: "#334155",
                accent: "#475569",
                flat: "#0F172A",
                pgreen: "#0f172a",
                fgreen: "#334155",
                tblue: "#1e293b",
                dblue: "#020617",
                background: "#f8fafc",
                surface: "#ffffff",
                surfaceHover: "#f1f5f9",
                foreground: "#020617",
                muted: "#64748b",
                border: "#e2e8f0",
            },
            dark: {
                primary: "#f8fafc",
                primaryHover: "#e2e8f0",
                primaryForeground: "#0f172a",
                secondary: "#cbd5e1",
                accent: "#94a3b8",
                flat: "#E2E8F0",
                pgreen: "#f8fafc",
                fgreen: "#e2e8f0",
                tblue: "#cbd5e1",
                dblue: "#ffffff",
                background: "#020617",
                surface: "#0f172a",
                surfaceHover: "#1e293b",
                foreground: "#f8fafc",
                muted: "#94a3b8",
                border: "rgba(255, 255, 255, 0.15)",
            },
        },
    },
];

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Converts a hex color string (e.g., #2E8B57, #FFF) or rgba into RGB numbers
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    if (!hex || typeof hex !== "string") return null;
    let clean = hex.trim();

    if (clean.startsWith("#")) {
        clean = clean.slice(1);
        if (clean.length === 3) {
            clean = clean.split("").map((c) => c + c).join("");
        }
        if (clean.length === 6) {
            const num = parseInt(clean, 16);
            if (isNaN(num)) return null;
            return {
                r: (num >> 16) & 255,
                g: (num >> 8) & 255,
                b: num & 255,
            };
        }
    }

    // Try parsing rgb(...) or rgba(...)
    const match = clean.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (match) {
        return {
            r: parseInt(match[1], 10),
            g: parseInt(match[2], 10),
            b: parseInt(match[3], 10),
        };
    }

    return null;
}

/**
 * Returns space-separated RGB string "R G B" suitable for Tailwind with opacity
 * Example: "#2E8B57" -> "46 139 87"
 */
export function hexToRgbString(hex: string, fallback = "0 0 0"): string {
    const rgb = hexToRgb(hex);
    if (!rgb) return fallback;
    return `${rgb.r} ${rgb.g} ${rgb.b}`;
}

/**
 * Relative WCAG luminance in [0, 1] for hex or rgb(a) strings.
 */
export function getRelativeLuminance(color: string): number | null {
    const rgb = hexToRgb(color);
    if (!rgb) return null;
    const toLinear = (channel: number) => {
        const srgb = channel / 255;
        return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

/**
 * WCAG 2.1 contrast ratio between two opaque colors (e.g. 4.5).
 */
export function getContrastRatio(foreground: string, background: string): number | null {
    const l1 = getRelativeLuminance(foreground);
    const l2 = getRelativeLuminance(background);
    if (l1 === null || l2 === null) return null;
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Pick a high-contrast foreground (#0f172a or #ffffff) for a given background color.
 * Uses 0.40 luminance threshold so medium brand greens/blues keep crisp white text
 * while bright golds/yellows/light surfaces switch to deep slate text.
 */
export function pickReadableForeground(background: string, darkFallback = "#0f172a", lightFallback = "#ffffff"): string {
    const lum = getRelativeLuminance(background);
    if (lum === null) return lightFallback;
    return lum > 0.40 ? darkFallback : lightFallback;
}

/**
 * Shift a hex/rgb color slightly darker (negative delta) or lighter (positive delta in [-1, 1]).
 */
export function shiftColorBrightness(color: string, delta: number): string {
    const rgb = hexToRgb(color);
    if (!rgb) return color;
    const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
    const mix = (channel: number) =>
        delta < 0
            ? clamp(channel * (1 + delta))
            : clamp(channel + (255 - channel) * delta);
    const toHex = (n: number) => n.toString(16).padStart(2, "0");
    return `#${toHex(mix(rgb.r))}${toHex(mix(rgb.g))}${toHex(mix(rgb.b))}`;
}

/**
 * Convert hex/rgb color into rgba(r, g, b, alpha) safely for tinted badge backgrounds.
 */
export function toRgbaTint(color: string, alpha: number, fallbackRgba = `rgba(37, 99, 235, ${alpha})`): string {
    const rgb = hexToRgb(color);
    if (!rgb) return fallbackRgba;
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

/**
 * Resolve every button, badge, and input override with smart fallbacks from the base palette.
 */
export function resolveThemePalette(palette: ThemePalette): ResolvedThemePalette {
    const gradientFrom = palette.gradientFrom || palette.pgreen;
    const gradientTo = palette.gradientTo || palette.fgreen;
    const gradientForeground = palette.gradientForeground || pickReadableForeground(gradientFrom);
    const flat = palette.flat || palette.primary;
    const flatHover = palette.flatHover || shiftColorBrightness(flat, -0.12);
    const flatForeground = palette.flatForeground || pickReadableForeground(flat, "#0f172a", palette.primaryForeground || "#ffffff");
    const secondaryHover = palette.secondaryHover || shiftColorBrightness(palette.secondary, -0.1);
    const secondaryForeground = palette.secondaryForeground || pickReadableForeground(palette.secondary);

    const outlineBg = palette.outlineBg || palette.surfaceHover || "transparent";
    const outlineText = palette.outlineText || palette.foreground;
    const outlineBorder = palette.outlineBorder || palette.border;
    const outlineHoverBg = palette.outlineHoverBg || palette.surfaceHover || "rgba(15, 23, 42, 0.04)";

    const badgeInfoText = palette.badgeInfoText || palette.primary;
    const badgeInfoBg = palette.badgeInfoBg || toRgbaTint(badgeInfoText, 0.12);
    const badgeAccentText = palette.badgeAccentText || palette.accent;
    const badgeAccentBg = palette.badgeAccentBg || toRgbaTint(badgeAccentText, 0.14);
    const badgeBrandText = palette.badgeBrandText || palette.pgreen;
    const badgeBrandBg = palette.badgeBrandBg || toRgbaTint(badgeBrandText, 0.14);

    const inputBg = palette.inputBg || palette.surfaceHover || palette.surface;
    const inputBorder = palette.inputBorder || palette.border;
    const inputText = palette.inputText || palette.foreground;
    const inputFocusRing = palette.inputFocusRing || palette.primary;

    return {
        ...palette,
        flat,
        gradientFrom,
        gradientTo,
        gradientForeground,
        flatHover,
        flatForeground,
        secondaryHover,
        secondaryForeground,
        outlineBg,
        outlineText,
        outlineBorder,
        outlineHoverBg,
        badgeInfoBg,
        badgeInfoText,
        badgeAccentBg,
        badgeAccentText,
        badgeBrandBg,
        badgeBrandText,
        inputBg,
        inputBorder,
        inputText,
        inputFocusRing,
    };
}

/**
 * Strip all fine-grained button/badge/input overrides so they dynamically inherit the base palette again.
 */
export function clearButtonPaletteOverrides(palette: ThemePalette): ThemePalette {
    const next: ThemePalette = { ...palette };
    for (const key of OPTIONAL_PALETTE_KEYS) {
        delete next[key];
    }
    return next;
}

/**
 * Build CSS variables for injection into layout head
 */
export function buildPaletteVars(palette: ThemePalette): string {
    const resolved = resolveThemePalette(palette);
    const vars: string[] = [
        `--app-primary:${resolved.primary}`,
        `--app-primary-rgb:${hexToRgbString(resolved.primary, "37 99 235")}`,
        `--app-primary-hover:${resolved.primaryHover}`,
        `--app-primary-foreground:${resolved.primaryForeground}`,
        `--app-secondary:${resolved.secondary}`,
        `--app-secondary-rgb:${hexToRgbString(resolved.secondary, "107 203 119")}`,
        `--app-secondary-hover:${resolved.secondaryHover}`,
        `--app-secondary-foreground:${resolved.secondaryForeground}`,
        `--app-accent:${resolved.accent}`,
        `--app-accent-rgb:${hexToRgbString(resolved.accent, "47 128 237")}`,
        `--app-flat:${resolved.flat}`,
        `--app-flat-rgb:${hexToRgbString(resolved.flat, "37 99 235")}`,
        `--app-btn-flat:${resolved.flat}`,
        `--app-btn-flat-hover:${resolved.flatHover}`,
        `--app-btn-flat-fg:${resolved.flatForeground}`,
        `--app-btn-gradient-from:${resolved.gradientFrom}`,
        `--app-btn-gradient-to:${resolved.gradientTo}`,
        `--app-btn-gradient-fg:${resolved.gradientForeground}`,
        `--app-btn-outline-bg:${resolved.outlineBg}`,
        `--app-btn-outline-text:${resolved.outlineText}`,
        `--app-btn-outline-border:${resolved.outlineBorder}`,
        `--app-btn-outline-hover-bg:${resolved.outlineHoverBg}`,
        `--app-badge-info-bg:${resolved.badgeInfoBg}`,
        `--app-badge-info-text:${resolved.badgeInfoText}`,
        `--app-badge-accent-bg:${resolved.badgeAccentBg}`,
        `--app-badge-accent-text:${resolved.badgeAccentText}`,
        `--app-badge-brand-bg:${resolved.badgeBrandBg}`,
        `--app-badge-brand-text:${resolved.badgeBrandText}`,
        `--app-input-bg:${resolved.inputBg}`,
        `--app-input-border:${resolved.inputBorder}`,
        `--app-input-text:${resolved.inputText}`,
        `--app-input-ring:${resolved.inputFocusRing}`,
        `--app-pgreen:${resolved.pgreen}`,
        `--app-pgreen-rgb:${hexToRgbString(resolved.pgreen, "46 139 87")}`,
        `--app-fgreen:${resolved.fgreen}`,
        `--app-fgreen-rgb:${hexToRgbString(resolved.fgreen, "107 203 119")}`,
        `--app-tblue:${resolved.tblue}`,
        `--app-tblue-rgb:${hexToRgbString(resolved.tblue, "47 128 237")}`,
        `--app-dblue:${resolved.dblue}`,
        `--app-dblue-rgb:${hexToRgbString(resolved.dblue, "31 78 121")}`,
        `--background:${resolved.background}`,
        `--surface:${resolved.surface}`,
        `--app-surface:${resolved.surface}`,
        `--app-surface-rgb:${hexToRgbString(resolved.surface, "255 255 255")}`,
        `--foreground:${resolved.foreground}`,
        `--app-ink:${resolved.foreground}`,
        `--app-cream:${resolved.background}`,
        `--muted:${resolved.muted}`,
        `--app-muted:${resolved.muted}`,
        `--border:${resolved.border}`,
        `--line:${resolved.border}`,
        `--app-line:${resolved.border}`,
    ];

    return vars.join(";") + ";";
}

export function buildColorCssVars(config: ColorConfig): string {
    const isSolid = config.buttonMode === "solid";
    const lightResolved = resolveThemePalette(config.light);
    const darkResolved = resolveThemePalette(config.dark);
    const lightCss = buildPaletteVars(config.light);
    const darkCss = buildPaletteVars(config.dark);

    const lightSolidBg = lightResolved.flat;
    const darkSolidBg = darkResolved.flat;

    const buttonVarsLight = isSolid
        ? `--app-btn-mode:solid;--app-btn-gradient-bg:${lightSolidBg};--app-btn-cta-bg:${lightSolidBg};--app-btn-gradient-active-fg:${lightResolved.flatForeground};`
        : `--app-btn-mode:gradient;--app-btn-gradient-bg:linear-gradient(135deg, ${lightResolved.gradientFrom} 0%, ${lightResolved.gradientTo} 100%);--app-btn-cta-bg:linear-gradient(135deg, ${lightResolved.gradientFrom} 0%, ${lightResolved.gradientTo} 100%);--app-btn-gradient-active-fg:${lightResolved.gradientForeground};`;

    const buttonVarsDark = isSolid
        ? `--app-btn-mode:solid;--app-btn-gradient-bg:${darkSolidBg};--app-btn-cta-bg:${darkSolidBg};--app-btn-gradient-active-fg:${darkResolved.flatForeground};`
        : `--app-btn-mode:gradient;--app-btn-gradient-bg:linear-gradient(135deg, ${darkResolved.gradientFrom} 0%, ${darkResolved.gradientTo} 100%);--app-btn-cta-bg:linear-gradient(135deg, ${darkResolved.gradientFrom} 0%, ${darkResolved.gradientTo} 100%);--app-btn-gradient-active-fg:${darkResolved.gradientForeground};`;

    const solidOverrideRules = isSolid
        ? `
.gradient-green,
.btn-gradient,
.btn-green,
[data-btn-type="gradient"] {
    background: var(--app-btn-gradient-bg) !important;
    background-image: none !important;
    color: var(--app-btn-gradient-active-fg, #ffffff) !important;
}
.dark .gradient-green,
.dark .btn-gradient,
.dark .btn-green,
[data-btn-type="gradient"].dark,
.dark [data-btn-type="gradient"] {
    background: var(--app-btn-gradient-bg) !important;
    background-image: none !important;
    color: var(--app-btn-gradient-active-fg, #ffffff) !important;
}
`
        : "";

    return [
        `:root { ${lightCss} ${buttonVarsLight} color-scheme: light; }`,
        `.dark { ${darkCss} ${buttonVarsDark} color-scheme: dark; }`,
        solidOverrideRules,
    ].join("");
}

// =============================================================================
// Schemas
// =============================================================================

const colorStringValidator = z.string().trim().min(3).max(50);

export const ThemePaletteSchema = z.object({
    primary: colorStringValidator,
    primaryHover: colorStringValidator,
    primaryForeground: colorStringValidator,
    secondary: colorStringValidator,
    accent: colorStringValidator,
    flat: colorStringValidator.optional(),
    pgreen: colorStringValidator,
    fgreen: colorStringValidator,
    tblue: colorStringValidator,
    dblue: colorStringValidator,
    background: colorStringValidator,
    surface: colorStringValidator,
    surfaceHover: colorStringValidator,
    foreground: colorStringValidator,
    muted: colorStringValidator,
    border: colorStringValidator,
    gradientFrom: colorStringValidator.optional(),
    gradientTo: colorStringValidator.optional(),
    gradientForeground: colorStringValidator.optional(),
    flatHover: colorStringValidator.optional(),
    flatForeground: colorStringValidator.optional(),
    secondaryHover: colorStringValidator.optional(),
    secondaryForeground: colorStringValidator.optional(),
    outlineBg: colorStringValidator.optional(),
    outlineText: colorStringValidator.optional(),
    outlineBorder: colorStringValidator.optional(),
    outlineHoverBg: colorStringValidator.optional(),
    badgeInfoBg: colorStringValidator.optional(),
    badgeInfoText: colorStringValidator.optional(),
    badgeAccentBg: colorStringValidator.optional(),
    badgeAccentText: colorStringValidator.optional(),
    badgeBrandBg: colorStringValidator.optional(),
    badgeBrandText: colorStringValidator.optional(),
    inputBg: colorStringValidator.optional(),
    inputBorder: colorStringValidator.optional(),
    inputText: colorStringValidator.optional(),
    inputFocusRing: colorStringValidator.optional(),
});

export const ColorConfigSchema = z.object({
    presetId: z.string().default("custom"),
    buttonMode: z.enum(["gradient", "solid"]).default("gradient"),
    light: ThemePaletteSchema,
    dark: ThemePaletteSchema,
});

export const ColorRevisionSchema = z.object({
    id: z.string().uuid(),
    name: z.string().min(1).max(60),
    config: ColorConfigSchema,
    createdAt: z.string().datetime(),
});

export const ColorRevisionsSchema = z.array(ColorRevisionSchema).max(20);

// =============================================================================
// Parsers
// =============================================================================

const BASE_PALETTE_KEYS: Array<keyof BasePaletteKeys> = [
    "primary",
    "primaryHover",
    "primaryForeground",
    "secondary",
    "accent",
    "flat",
    "pgreen",
    "fgreen",
    "tblue",
    "dblue",
    "background",
    "surface",
    "surfaceHover",
    "foreground",
    "muted",
    "border",
];

function safePalette(obj: unknown, fallback: ThemePalette): ThemePalette {
    if (!obj || typeof obj !== "object") return { ...fallback };
    const p = obj as Record<string, unknown>;
    const res: Partial<ThemePalette> = {};
    for (const key of BASE_PALETTE_KEYS) {
        if (typeof p[key] === "string" && (p[key] as string).trim().length >= 3) {
            res[key] = (p[key] as string).trim();
        } else {
            res[key] = fallback[key];
        }
    }
    for (const key of OPTIONAL_PALETTE_KEYS) {
        if (typeof p[key] === "string" && (p[key] as string).trim().length >= 3) {
            res[key] = (p[key] as string).trim();
        } else if (typeof fallback[key] === "string" && (fallback[key] as string).trim().length >= 3) {
            res[key] = fallback[key];
        }
    }
    return res as ThemePalette;
}

/** Fill any missing palette key (including newer ones like `flat`) from defaults. */
export function completeColorConfig(input: {
    presetId?: string;
    buttonMode?: unknown;
    light?: unknown;
    dark?: unknown;
} | null | undefined): ColorConfig {
    if (!input || typeof input !== "object") {
        return {
            presetId: DEFAULT_COLOR_CONFIG.presetId,
            buttonMode: "gradient",
            light: { ...DEFAULT_LIGHT_PALETTE },
            dark: { ...DEFAULT_DARK_PALETTE },
        };
    }
    const presetId = typeof input.presetId === "string" ? input.presetId.trim() : "";
    const buttonMode: ButtonMode = input.buttonMode === "solid" ? "solid" : "gradient";
    return {
        presetId: presetId || "custom",
        buttonMode,
        light: safePalette(input.light, DEFAULT_LIGHT_PALETTE),
        dark: safePalette(input.dark, DEFAULT_DARK_PALETTE),
    };
}

export function parseColorConfig(raw: string | null): ColorConfig {
    if (!raw) return { ...DEFAULT_COLOR_CONFIG };
    try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return { ...DEFAULT_COLOR_CONFIG };
        const presetId = typeof parsed.presetId === "string" ? parsed.presetId : "custom";
        const buttonMode: ButtonMode = parsed.buttonMode === "solid" ? "solid" : "gradient";
        const light = safePalette(parsed.light, DEFAULT_LIGHT_PALETTE);
        const dark = safePalette(parsed.dark, DEFAULT_DARK_PALETTE);
        return { presetId, buttonMode, light, dark };
    } catch {
        return { ...DEFAULT_COLOR_CONFIG };
    }
}

export function parseColorRevisions(raw: string | null): ColorRevision[] {
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        const result = ColorRevisionsSchema.safeParse(parsed);
        if (!result.success) return [];
        return result.data.map((rev) => ({
            id: rev.id,
            name: rev.name,
            createdAt: rev.createdAt,
            config: completeColorConfig(rev.config),
        }));
    } catch {
        return [];
    }
}
