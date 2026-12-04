/**
 * Typography Config (Server-Only)
 * -----------------------------------------------------------------------------
 * Server-side functions that interact with the database.
 * All types, constants, and pure functions are now in typography-shared.ts
 * which can be imported safely in client components.
 */

import "server-only";
import { connection } from "next/server";
import { getPlatformSetting } from "@/lib/platform-settings";
import {
    type TypographyConfig,
    type TypographyRevision,
    DEFAULT_TYPOGRAPHY_CONFIG,
    parseTypographyConfig,
    parseTypographyRevisions,
} from "@/lib/typography-shared";

// Re-export everything from shared for backward compatibility
export * from "@/lib/typography-shared";

// =============================================================================
// Server-Only Functions
// =============================================================================

/**
 * Server-side: read typography_active from DB, parse with per-field fallback.
 * Always succeeds — returns DEFAULT_TYPOGRAPHY_CONFIG on any error.
 */
export async function getTypographyConfig(): Promise<TypographyConfig> {
    await connection();
    try {
        const raw = await getPlatformSetting("typography_active");
        return parseTypographyConfig(raw);
    } catch {
        return { ...DEFAULT_TYPOGRAPHY_CONFIG };
    }
}

/**
 * Server-side: read typography_revisions from DB.
 * Returns [] on any error or if the key is not set.
 */
export async function getTypographyRevisions(): Promise<TypographyRevision[]> {
    try {
        const raw = await getPlatformSetting("typography_revisions");
        return parseTypographyRevisions(raw);
    } catch {
        return [];
    }
}
