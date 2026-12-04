/**
 * Color Config (Server-Only)
 * -----------------------------------------------------------------------------
 * Server-side functions to query and persist active color config and revisions
 * stored in the platform_settings database table.
 */

import "server-only";
import { connection } from "next/server";
import { getPlatformSetting } from "@/lib/platform-settings";
import {
    type ColorConfig,
    type ColorRevision,
    DEFAULT_COLOR_CONFIG,
    parseColorConfig,
    parseColorRevisions,
} from "@/lib/color-shared";

// Re-export everything from shared for server convenience
export * from "@/lib/color-shared";

// =============================================================================
// Server-Only Functions
// =============================================================================

export const COLOR_ACTIVE_KEY = "color_active";
export const COLOR_REVISIONS_KEY = "color_revisions";

/**
 * Server-side: read color_active from DB, parse with per-field fallback.
 * Always succeeds — returns DEFAULT_COLOR_CONFIG on any error or missing setting.
 */
export async function getColorConfig(): Promise<ColorConfig> {
    await connection();
    try {
        const raw = await getPlatformSetting(COLOR_ACTIVE_KEY);
        return parseColorConfig(raw);
    } catch {
        return { ...DEFAULT_COLOR_CONFIG };
    }
}

/**
 * Server-side: read color_revisions from DB.
 * Returns [] on any error or if the key is not set.
 */
export async function getColorRevisions(): Promise<ColorRevision[]> {
    try {
        const raw = await getPlatformSetting(COLOR_REVISIONS_KEY);
        return parseColorRevisions(raw);
    } catch {
        return [];
    }
}
