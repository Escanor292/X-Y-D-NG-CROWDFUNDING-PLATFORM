/**
 * Brand config (server-only). Stored in platform_settings.brand_active.
 */

import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPlatformSetting } from "@/lib/platform-settings";
import { BRAND_LIBRARY_KEY, mergeBrandLibrary, parseStoredAssets, type BrandAsset } from "@/lib/brand-library";
import {
    DEFAULT_BRAND_CONFIG,
    DEFAULT_BRAND_NAME,
    parseBrandConfig,
    type BrandConfig,
    type HeroSlide,
} from "@/lib/brand-shared";

export const BRAND_ACTIVE_KEY = "brand_active";

export const getBrandLibrary = cache(async (): Promise<BrandAsset[]> => {
    await connection();
    try {
        return mergeBrandLibrary(parseStoredAssets(await getPlatformSetting(BRAND_LIBRARY_KEY)));
    } catch {
        return mergeBrandLibrary([]);
    }
});

export const getBrandConfig = cache(async (): Promise<BrandConfig> => {
    await connection();
    try {
        return parseBrandConfig(await getPlatformSetting(BRAND_ACTIVE_KEY));
    } catch {
        return { ...DEFAULT_BRAND_CONFIG, heroImages: [] };
    }
});

export async function getConfiguredBrandName(): Promise<string> {
    try {
        return parseBrandConfig(await getPlatformSetting(BRAND_ACTIVE_KEY)).brandName;
    } catch {
        return DEFAULT_BRAND_NAME;
    }
}

export const getCampaignHeroSlides = cache(async (limit: number): Promise<HeroSlide[]> => {
    await connection();
    const take = Math.min(12, Math.max(1, Math.round(limit) || 6));
    try {
        const rows = await prisma.campaigns.findMany({
            where: {
                status: "ACTIVE",
                imageUrl: { not: null },
            },
            select: {
                title: true,
                slug: true,
                imageUrl: true,
            },
            orderBy: [{ isFeatured: "desc" }, { updatedAt: "desc" }],
            take,
        });
        return rows.flatMap((row: { title: string; slug: string; imageUrl: string | null }) => {
            const url = row.imageUrl?.trim();
            if (!url || !row.slug || /[\\/?#]|\.\./.test(row.slug)) return [];
            return [{
                url,
                title: row.title,
                href: `/campaigns/${row.slug}`,
            }];
        });
    } catch (error) {
        console.warn("[BRAND CAMPAIGN SLIDES]", error);
        return [];
    }
});
