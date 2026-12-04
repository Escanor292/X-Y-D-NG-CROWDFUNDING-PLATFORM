/**
 * Brand image library. Built-in items always stay first and cannot be deleted.
 * Custom additions are stored separately in platform_settings.
 */

import { z } from "zod";
import {
    CNTT_ICON_PATH,
    LAC_HONG_CRANE_PATH,
    LAC_HONG_LOGO_PATH,
    isSafeAssetUrl,
} from "@/lib/brand-shared";

export const BRAND_LIBRARY_KEY = "brand_library";
export const LIBRARY_KINDS = ["logo", "icon", "hero"] as const;
export type LibraryKind = (typeof LIBRARY_KINDS)[number];
export const MAX_CUSTOM_ASSETS = 80;

export interface BrandAsset {
    id: string;
    kind: LibraryKind;
    url: string | null;
    title: string;
    locked: boolean;
    hideWordmark: boolean;
}

export const BUILTIN_BRAND_ASSETS: BrandAsset[] = [
    { id: "logo-mam", kind: "logo", url: null, title: "Seed of hope", locked: true, hideWordmark: false },
    { id: "logo-lhu", kind: "logo", url: LAC_HONG_LOGO_PATH, title: "Lạc Hồng", locked: true, hideWordmark: true },
    { id: "icon-mam", kind: "icon", url: null, title: "Seed of hope", locked: true, hideWordmark: false },
    { id: "icon-cntt", kind: "icon", url: CNTT_ICON_PATH, title: "Lạc Hồng", locked: true, hideWordmark: false },
    { id: "hero-mam", kind: "hero", url: null, title: "Seed of hope", locked: true, hideWordmark: false },
    { id: "hero-crane", kind: "hero", url: LAC_HONG_CRANE_PATH, title: "Lạc Hồng crane", locked: true, hideWordmark: false },
];

const StoredAssetSchema = z.object({
    id: z.string().trim().min(1).max(80),
    kind: z.enum(LIBRARY_KINDS),
    url: z.string().trim().max(500),
    title: z.string().trim().max(60),
    hideWordmark: z.boolean().optional(),
});

function isBuiltin(kind: LibraryKind, url: string | null) {
    return BUILTIN_BRAND_ASSETS.some((item) => item.kind === kind && item.url === url);
}

export function parseStoredAssets(raw: string | null | undefined): BrandAsset[] {
    if (!raw) return [];
    try {
        const parsed = z.array(z.unknown()).max(MAX_CUSTOM_ASSETS).safeParse(JSON.parse(raw));
        if (!parsed.success) return [];
        const seen = new Set<string>();
        const assets: BrandAsset[] = [];
        for (const row of parsed.data) {
            const item = StoredAssetSchema.safeParse(row);
            if (!item.success) continue;
            if (!isSafeAssetUrl(item.data.url) || isBuiltin(item.data.kind, item.data.url)) continue;
            if (BUILTIN_BRAND_ASSETS.some((builtin) => builtin.id === item.data.id)) continue;
            const key = `${item.data.kind}:${item.data.url}`;
            if (seen.has(key)) continue;
            seen.add(key);
            assets.push({
                id: item.data.id,
                kind: item.data.kind,
                url: item.data.url,
                title: item.data.title || "Untitled",
                locked: false,
                hideWordmark: item.data.kind === "logo" && item.data.hideWordmark === true,
            });
        }
        return assets;
    } catch {
        return [];
    }
}

export function mergeBrandLibrary(stored: BrandAsset[]): BrandAsset[] {
    return [...BUILTIN_BRAND_ASSETS, ...stored.filter((item) => !item.locked)];
}

export function libraryAdd(
    stored: BrandAsset[],
    input: { id: string; kind: LibraryKind; url: string; title: string; hideWordmark?: boolean },
): { stored: BrandAsset[]; error?: string } {
    const url = input.url.trim();
    const title = input.title.trim().slice(0, 60) || "Untitled";
    if (!LIBRARY_KINDS.includes(input.kind)) return { stored, error: "Invalid image type." };
    if (!isSafeAssetUrl(url)) return { stored, error: "Invalid image URL." };
    if (isBuiltin(input.kind, url)) return { stored, error: "This image is already available in the library." };
    if (stored.some((item) => item.kind === input.kind && item.url === url)) {
        return { stored, error: "This image is already in the library." };
    }
    if (stored.length >= MAX_CUSTOM_ASSETS) {
        return { stored, error: `The library keeps only ${MAX_CUSTOM_ASSETS} custom images.` };
    }
    return {
        stored: [
            ...stored,
            {
                id: input.id,
                kind: input.kind,
                url,
                title,
                locked: false,
                hideWordmark: input.kind === "logo" && input.hideWordmark === true,
            },
        ],
    };
}

export function libraryRename(stored: BrandAsset[], id: string, title: string): { stored: BrandAsset[]; error?: string } {
    if (BUILTIN_BRAND_ASSETS.some((item) => item.id === id)) {
        return { stored, error: "Built-in images cannot be renamed." };
    }
    const nextTitle = title.trim().slice(0, 60);
    if (!nextTitle) return { stored, error: "Name cannot be empty." };
    if (!stored.some((item) => item.id === id)) return { stored, error: "Image not found in the library." };
    return {
        stored: stored.map((item) => (item.id === id ? { ...item, title: nextTitle } : item)),
    };
}

export function librarySetWordmark(
    stored: BrandAsset[],
    id: string,
    hideWordmark: boolean,
): { stored: BrandAsset[]; error?: string } {
    const current = stored.find((item) => item.id === id);
    if (!current || current.kind !== "logo") return { stored, error: "Only logos you added can be edited here." };
    return {
        stored: stored.map((item) => (item.id === id ? { ...item, hideWordmark } : item)),
    };
}

export function libraryDelete(stored: BrandAsset[], id: string): { stored: BrandAsset[]; error?: string } {
    if (BUILTIN_BRAND_ASSETS.some((item) => item.id === id)) {
        return { stored, error: "Built-in images cannot be deleted." };
    }
    if (!stored.some((item) => item.id === id)) return { stored, error: "Image not found in the library." };
    return { stored: stored.filter((item) => item.id !== id) };
}
