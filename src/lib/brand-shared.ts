/**
 * Brand assets shared (client-safe): logo, favicon, homepage hero card.
 */

import { z } from "zod";

export const HERO_MODES = ["current", "rotate", "pointer"] as const;
export type HeroMode = (typeof HERO_MODES)[number];

export const HERO_MARKS = ["leaf", "crane"] as const;
export type HeroMark = (typeof HERO_MARKS)[number];

export const MAX_HERO_IMAGES = 12;
export const DEFAULT_BRAND_NAME = "Tử Tế Fund";
export const DEFAULT_ICON_PATH = "/brand/default-icon.svg";
export const LAC_HONG_LOGO_PATH = "/brand/lhu-lockup.png";
export const LAC_HONG_CRANE_PATH = "/brand/lhu-crane.png";
export const CNTT_ICON_PATH = "/brand/cntt-mark.png";

export interface HeroImage {
    url: string;
    title: string;
}

export interface HeroSlide {
    url: string;
    title: string;
    href?: string;
}

export interface BrandConfig {
    brandName: string;
    logoUrl: string | null;
    iconUrl: string | null;
    hideWordmark: boolean;
    heroMark: HeroMark;
    heroMode: HeroMode;
    heroIntervalSec: number;
    heroImages: HeroImage[];
    useCampaignImages: boolean;
    campaignLimit: number;
}

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
    brandName: DEFAULT_BRAND_NAME,
    logoUrl: null,
    iconUrl: null,
    hideWordmark: false,
    heroMark: "leaf",
    heroMode: "current",
    heroIntervalSec: 5,
    heroImages: [],
    useCampaignImages: false,
    campaignLimit: 6,
};

export const LAC_HONG_BRAND_PATCH: Pick<
    BrandConfig,
    "logoUrl" | "iconUrl" | "hideWordmark" | "heroMark" | "heroMode"
> = {
    logoUrl: LAC_HONG_LOGO_PATH,
    iconUrl: CNTT_ICON_PATH,
    hideWordmark: true,
    heroMark: "crane",
    heroMode: "current",
};

export function isSafeAssetUrl(value: string): boolean {
    const url = value.trim();
    if (!url || url.length > 500) return false;
    if (/[\u0000-\u001F\u007F]/.test(url)) return false;
    if (url.startsWith("/") && !url.startsWith("//")) {
        return !url.includes("\\") && !url.includes("..");
    }
    try {
        const parsed = new URL(url);
        if (parsed.username || parsed.password) return false;
        return parsed.protocol === "https:";
    } catch {
        return false;
    }
}

const OptionalUrl = z
    .union([z.string().max(500), z.null()])
    .transform((value) => {
        const trimmed = (value ?? "").trim();
        return trimmed ? trimmed : null;
    })
    .refine((value) => value === null || isSafeAssetUrl(value), "Invalid URL");

export const BrandConfigSchema = z.object({
    brandName: z
        .union([z.string().max(60), z.null()])
        .optional()
        .transform((value) => {
            const trimmed = (value ?? "").trim();
            return trimmed || DEFAULT_BRAND_NAME;
        }),
    logoUrl: OptionalUrl,
    iconUrl: OptionalUrl,
    hideWordmark: z.boolean().default(false),
    heroMark: z.enum(HERO_MARKS).default("leaf"),
    heroMode: z.enum(HERO_MODES),
    heroIntervalSec: z.number().int().min(2).max(30),
    heroImages: z
        .array(
            z.object({
                url: z.string().trim().max(500).refine(isSafeAssetUrl, "Invalid URL"),
                title: z.string().trim().max(80),
            }),
        )
        .max(MAX_HERO_IMAGES),
    useCampaignImages: z.boolean(),
    campaignLimit: z.number().int().min(1).max(MAX_HERO_IMAGES),
});

export function parseBrandConfig(raw: string | null | undefined): BrandConfig {
    if (!raw) return { ...DEFAULT_BRAND_CONFIG, heroImages: [] };
    try {
        const parsed = BrandConfigSchema.safeParse(JSON.parse(raw));
        if (!parsed.success) return { ...DEFAULT_BRAND_CONFIG, heroImages: [] };
        return parsed.data;
    } catch {
        return { ...DEFAULT_BRAND_CONFIG, heroImages: [] };
    }
}

export function mergeHeroSlides(manual: HeroSlide[], campaigns: HeroSlide[], cap = MAX_HERO_IMAGES): HeroSlide[] {
    const seen = new Set<string>();
    const slides: HeroSlide[] = [];
    for (const slide of [...manual, ...campaigns]) {
        const url = slide.url.trim();
        if (!url || !isSafeAssetUrl(url) || seen.has(url)) continue;
        seen.add(url);
        slides.push({
            url,
            title: slide.title.trim().slice(0, 80),
            href: slide.href,
        });
        if (slides.length >= cap) break;
    }
    return slides;
}

export function iconMime(url: string): string {
    const path = url.split("?")[0].toLowerCase();
    if (path.endsWith(".svg")) return "image/svg+xml";
    if (path.endsWith(".jpg") || path.endsWith(".jpeg")) return "image/jpeg";
    if (path.endsWith(".webp")) return "image/webp";
    if (path.endsWith(".gif")) return "image/gif";
    return "image/png";
}
