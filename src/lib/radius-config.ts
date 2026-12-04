/**
 * Radius Config (Server-Only)
 * -----------------------------------------------------------------------------
 * Đọc cấu hình bo góc đang áp dụng từ bảng platform_settings.
 * Toàn bộ type/hàm thuần nằm ở radius-shared.ts (dùng được ở client).
 */

import "server-only";
import { connection } from "next/server";
import { getPlatformSetting } from "@/lib/platform-settings";
import { type RadiusConfig, DEFAULT_RADIUS_CONFIG, parseRadiusConfig } from "@/lib/radius-shared";

// Re-export để phía server import một chỗ
export * from "@/lib/radius-shared";

export const RADIUS_ACTIVE_KEY = "radius_active";

/**
 * Server-side: đọc radius_active. Luôn thành công — trả mặc định khi thiếu
 * cấu hình hoặc lỗi, nên giao diện không bao giờ vỡ vì thiếu bảng ghi.
 */
export async function getRadiusConfig(): Promise<RadiusConfig> {
    await connection();
    try {
        const raw = await getPlatformSetting(RADIUS_ACTIVE_KEY);
        return parseRadiusConfig(raw);
    } catch {
        return { ...DEFAULT_RADIUS_CONFIG };
    }
}
