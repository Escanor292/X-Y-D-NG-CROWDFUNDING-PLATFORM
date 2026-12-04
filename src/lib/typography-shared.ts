/**
 * Typography Shared (Client-Safe)
 * -----------------------------------------------------------------------------
 * Types, constants, and pure functions that can be safely imported in both
 * client and server components. NO server-only imports here.
 */

import { z } from "zod";
import {
    extractGoogleFontName,
    getGoogleFontEmbedUrl,
    getGoogleFontFamilyCss,
    isValidGoogleFontName,
} from "@/lib/fonts/google-fonts";

// =============================================================================
// Types
// =============================================================================

export type BuiltinHeadingFontKey =
    | "playfair"
    | "be-vietnam"
    | "montserrat"
    | "lora"
    | "inter"
    | "roboto";

export type HeadingFontKey = BuiltinHeadingFontKey | (string & {});

export type BuiltinBodyFontKey =
    | "source-sans"
    | "inter"
    | "nunito"
    | "be-vietnam"
    | "roboto";

export type BodyFontKey = BuiltinBodyFontKey | (string & {});

export type LineHeight = 1.4 | 1.6 | 1.8;

export interface TypographyConfig {
    headingFont: HeadingFontKey;
    bodyFont: BodyFontKey;
    fontScale: number;
    lineHeight: LineHeight;
}

export interface TypographyRevision {
    id: string;
    name: string;
    config: TypographyConfig;
    createdAt: string;
}

// =============================================================================
// Constants
// =============================================================================

export const DEFAULT_TYPOGRAPHY_CONFIG: TypographyConfig = {
    headingFont: "playfair",
    bodyFont: "source-sans",
    fontScale: 1,
    lineHeight: 1.6,
};

export interface TypographyPreset {
    id: string;
    name: string;
    description: string;
    config: TypographyConfig;
}

export const TYPOGRAPHY_PRESETS: TypographyPreset[] = [
    {
        id: "tute-original",
        name: "Tu Te Original",
        description: "Playfair headings, Source Sans 3 body. Current default if you have not changed it.",
        config: { ...DEFAULT_TYPOGRAPHY_CONFIG },
    },
    {
        id: "lac-hong",
        name: "Lạc Hồng",
        description: "The school logo is an image, not an embedded font. The LAC HONG UNIVERSITY and KHOA CÔNG NGHỆ THÔNG TIN lines sit close to bold Montserrat. Body text uses Be Vietnam Pro so Vietnamese with diacritics stays clear. The Powered by line is an italic serif and is used only on the logo.",
        config: {
            headingFont: "montserrat",
            bodyFont: "be-vietnam",
            fontScale: 1,
            lineHeight: 1.6,
        },
    },
];

export const HEADING_FONT_VAR_MAP: Record<BuiltinHeadingFontKey, string> = {
    "playfair": "var(--font-playfair)",
    "be-vietnam": "var(--font-be-vietnam)",
    "montserrat": "var(--font-montserrat)",
    "lora": "var(--font-lora)",
    "inter": "var(--font-inter)",
    "roboto": "var(--font-roboto)",
};

export const BODY_FONT_VAR_MAP: Record<BuiltinBodyFontKey, string> = {
    "source-sans": "var(--font-source-sans)",
    "inter": "var(--font-inter)",
    "nunito": "var(--font-nunito)",
    "be-vietnam": "var(--font-be-vietnam)",
    "roboto": "var(--font-roboto)",
};

export const HEADING_FONT_OPTIONS = [
    { key: "playfair", label: "Playfair Display", variable: "var(--font-playfair)" },
    { key: "be-vietnam", label: "Be Vietnam Pro", variable: "var(--font-be-vietnam)" },
    { key: "montserrat", label: "Montserrat", variable: "var(--font-montserrat)" },
    { key: "lora", label: "Lora", variable: "var(--font-lora)" },
    { key: "inter", label: "Inter", variable: "var(--font-inter)" },
    { key: "roboto", label: "Roboto", variable: "var(--font-roboto)" },
] as const;

export const BODY_FONT_OPTIONS = [
    { key: "source-sans", label: "Source Sans 3", variable: "var(--font-source-sans)" },
    { key: "inter", label: "Inter", variable: "var(--font-inter)" },
    { key: "nunito", label: "Nunito", variable: "var(--font-nunito)" },
    { key: "be-vietnam", label: "Be Vietnam Pro", variable: "var(--font-be-vietnam)" },
    { key: "roboto", label: "Roboto", variable: "var(--font-roboto)" },
] as const;

export const VALID_SCALES = [0.85, 0.9, 0.95, 1.0, 1.05, 1.1, 1.15, 1.2] as const;
export const VALID_LINE_HEIGHTS = [1.4, 1.6, 1.8] as const;

// =============================================================================
// Schemas
// =============================================================================

const fontStringValidator = z.string().trim().min(1).max(100).refine((val) => {
    if (Object.keys(HEADING_FONT_VAR_MAP).includes(val)) return true;
    if (Object.keys(BODY_FONT_VAR_MAP).includes(val)) return true;
    return Boolean(extractGoogleFontName(val));
}, { message: "Invalid font name" });

export const TypographyConfigSchema = z.object({
    headingFont: fontStringValidator.default("playfair"),
    bodyFont: fontStringValidator.default("source-sans"),
    fontScale: z.number().min(0.85).max(1.20).default(1),
    lineHeight: z.union([z.literal(1.4), z.literal(1.6), z.literal(1.8)]).default(1.6),
});

export const TypographyRevisionSchema = z.object({
    id: z.string().uuid(),
    name: z.string().min(1).max(50),
    config: TypographyConfigSchema,
    createdAt: z.string().datetime(),
});

export const TypographyRevisionsSchema = z.array(TypographyRevisionSchema).max(10);

// =============================================================================
// Pure Functions (Client-Safe)
// =============================================================================

export function resolveFontVar(fontKey: string, type: "heading" | "body"): string {
    if (type === "heading" && fontKey in HEADING_FONT_VAR_MAP) {
        return HEADING_FONT_VAR_MAP[fontKey as BuiltinHeadingFontKey];
    }
    if (type === "body" && fontKey in BODY_FONT_VAR_MAP) {
        return BODY_FONT_VAR_MAP[fontKey as BuiltinBodyFontKey];
    }
    const clean = extractGoogleFontName(fontKey);
    if (clean) {
        return getGoogleFontFamilyCss(clean);
    }
    return type === "heading" ? HEADING_FONT_VAR_MAP["playfair"] : BODY_FONT_VAR_MAP["source-sans"];
}

export function buildTypographyCssVars(config: TypographyConfig): string {
    const displayVar = resolveFontVar(config.headingFont, "heading");
    const bodyVar = resolveFontVar(config.bodyFont, "body");

    const imports: string[] = [];
    const headingClean = extractGoogleFontName(config.headingFont);
    if (headingClean && !(config.headingFont in HEADING_FONT_VAR_MAP)) {
        imports.push(`@import url('${getGoogleFontEmbedUrl(headingClean)}');`);
    }
    const bodyClean = extractGoogleFontName(config.bodyFont);
    if (bodyClean && bodyClean !== headingClean && !(config.bodyFont in BODY_FONT_VAR_MAP)) {
        imports.push(`@import url('${getGoogleFontEmbedUrl(bodyClean)}');`);
    }

    return [
        ...imports,
        // Next/font defines --font-* on <html>. Declaring these on :root
        // before that class existed made var() invalid, so the site kept the old font.
        `:root,body{`,
        `--app-font-display:${displayVar};`,
        `--app-font-body:${bodyVar};`,
        `--app-font-scale:${config.fontScale};`,
        `--app-line-height:${config.lineHeight};`,
        `}`,
        `body{font-family:var(--app-font-body),var(--font-source-sans),system-ui,sans-serif !important;line-height:var(--app-line-height);}`,
        `h1,h2,h3,h4,h5,h6{font-family:var(--app-font-display),var(--font-playfair),Georgia,serif}`,
        `html{font-size:calc(var(--app-font-scale)*16px)}`,
    ].join("");
}

export function parseTypographyConfig(raw: string | null): TypographyConfig {
    if (!raw) return { ...DEFAULT_TYPOGRAPHY_CONFIG };
    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        return { ...DEFAULT_TYPOGRAPHY_CONFIG };
    }
    if (!parsed || typeof parsed !== "object") {
        return { ...DEFAULT_TYPOGRAPHY_CONFIG };
    }
    const obj = parsed as Record<string, unknown>;

    const headingFont = TypographyConfigSchema.shape.headingFont.safeParse(obj.headingFont).success
        ? (obj.headingFont as HeadingFontKey)
        : DEFAULT_TYPOGRAPHY_CONFIG.headingFont;

    const bodyFont = TypographyConfigSchema.shape.bodyFont.safeParse(obj.bodyFont).success
        ? (obj.bodyFont as BodyFontKey)
        : DEFAULT_TYPOGRAPHY_CONFIG.bodyFont;

    const fontScale = TypographyConfigSchema.shape.fontScale.safeParse(obj.fontScale).success
        ? (obj.fontScale as number)
        : DEFAULT_TYPOGRAPHY_CONFIG.fontScale;

    const lineHeight = TypographyConfigSchema.shape.lineHeight.safeParse(obj.lineHeight).success
        ? (obj.lineHeight as LineHeight)
        : DEFAULT_TYPOGRAPHY_CONFIG.lineHeight;

    return { headingFont, bodyFont, fontScale, lineHeight };
}

export function parseTypographyRevisions(raw: string | null): TypographyRevision[] {
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        const result = TypographyRevisionsSchema.safeParse(parsed);
        return result.success ? result.data : [];
    } catch {
        return [];
    }
}
