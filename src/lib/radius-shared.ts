/**
 * Radius Design System Shared (Client-Safe)
 * -----------------------------------------------------------------------------
 * Quy chuẩn bo góc (corner radius) dùng chung cho toàn nền tảng.
 *
 * Nguyên tắc chuyên nghiệp:
 * 1. Chỉ có MỘT thang 7 bậc, suy ra từ một mốc duy nhất `base` (mặc định 8px).
 *    base = 8 -> xs 4 · sm 6 · md 8 · lg 12 · xl 16 · 2xl 24 · 3xl 32 · 4xl 40 · 5xl 48.
 *    Đây đúng là bộ bo góc nền tảng đang dùng, nên bật tính năng không đổi giao diện.
 * 2. Mỗi thành phần dùng bậc theo VAI TRÒ, không theo cảm tính:
 *    - control (nút, ô nhập, tab) = bậc lg
 *    - card (card, item danh sách) = bậc xl
 *    - panel (modal, drawer, khối lớn) = bậc 2xl
 *    - pill (nhãn, chip, avatar) = bo tròn hoàn toàn
 * 3. Bo góc lồng nhau: R_trong = max(0, R_ngoài - padding) để hai đường cong
 *    đồng tâm, không bị "góc giả".
 *
 * File này không import server-only, dùng được ở cả client và server.
 */

import { z } from "zod";

// =============================================================================
// Types
// =============================================================================

export type RadiusStepKey = "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl";

export type RadiusRole = "control" | "card" | "panel";

export interface RadiusSteps {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    "2xl": number;
    "3xl": number;
    "4xl": number;
    "5xl": number;
}

export interface RadiusConfig {
    presetId: string;
    /** Mốc neo của thang bo góc (px). 8px cho đúng bộ bo góc hiện tại. */
    base: number;
    /** Ghi đè riêng cho nút/ô nhập (px). null = theo thang. */
    control: number | null;
    /** Ghi đè riêng cho card (px). null = theo thang. */
    card: number | null;
    /** Ghi đè riêng cho panel/modal (px). null = theo thang. */
    panel: number | null;
}

export interface RadiusPreset {
    id: string;
    name: string;
    description: string;
    config: RadiusConfig;
}

// =============================================================================
// Constants
// =============================================================================

export const DEFAULT_RADIUS_CONFIG: RadiusConfig = {
    presetId: "standard",
    base: 8,
    control: null,
    card: null,
    panel: null,
};

export const RADIUS_BASE_MIN = 0;
export const RADIUS_BASE_MAX = 16;

/** padding mặc định của card, dùng cho công thức bo góc lồng nhau */
export const CARD_PADDING_PX = 12;

/** Vai trò -> bậc trong thang */
export const RADIUS_ROLE_STEP: Record<RadiusRole, RadiusStepKey> = {
    control: "lg",
    card: "xl",
    panel: "2xl",
};

export const RADIUS_PRESETS: RadiusPreset[] = [
    {
        id: "standard",
        name: "Chuẩn (mặc định)",
        description: "Mốc 8px — nút 12 · card 16 · panel 24. Đúng bộ bo góc nền tảng đang chạy.",
        config: { ...DEFAULT_RADIUS_CONFIG },
    },
    {
        id: "square",
        name: "Vuông (0px)",
        description: "Không bo góc. Hợp bảng dữ liệu, báo cáo, phong cách in ấn.",
        config: { presetId: "square", base: 0, control: null, card: null, panel: null },
    },
    {
        id: "compact",
        name: "Gọn / Doanh nghiệp",
        description: "Mốc 4px — nút 6 · card 8 · panel 12. Gọn gàng cho dashboard nhiều số liệu.",
        config: { presetId: "compact", base: 4, control: null, card: null, panel: null },
    },
    {
        id: "soft",
        name: "Mềm",
        description: "Mốc 10px — nút 15 · card 20 · panel 30. Mềm hơn chuẩn một nhịp.",
        config: { presetId: "soft", base: 10, control: null, card: null, panel: null },
    },
    {
        id: "round",
        name: "Tròn trịa",
        description: "Mốc 14px — nút 21 · card 28 · panel 42. Phong cách thân thiện, trẻ trung.",
        config: { presetId: "round", base: 14, control: null, card: null, panel: null },
    },
];

// =============================================================================
// Pure Functions (Client-Safe)
// =============================================================================

function round1(value: number): number {
    return Math.round(value * 10) / 10;
}

/** Sinh thang 9 bậc từ mốc `base` (px). */
export function radiusSteps(base: number): RadiusSteps {
    const safe = Number.isFinite(base) ? base : DEFAULT_RADIUS_CONFIG.base;
    const b = Math.min(20, Math.max(0, safe));
    return {
        xs: round1(b * 0.5),
        sm: round1(b * 0.75),
        md: round1(b),
        lg: round1(b * 1.5),
        xl: round1(b * 2),
        "2xl": round1(b * 3),
        "3xl": round1(b * 4),
        "4xl": round1(b * 5),
        "5xl": round1(b * 6),
    };
}

/** Giá trị px thực tế của 3 vai trò + bo góc lồng trong card. */
export function resolveRadiusRoles(config: RadiusConfig): {
    control: number;
    card: number;
    panel: number;
    inner: number;
} {
    const steps = radiusSteps(config.base);
    const control = config.control ?? steps[RADIUS_ROLE_STEP.control];
    const card = config.card ?? steps[RADIUS_ROLE_STEP.card];
    const panel = config.panel ?? steps[RADIUS_ROLE_STEP.panel];
    return {
        control,
        card,
        panel,
        inner: Math.max(0, round1(card - CARD_PADDING_PX)),
    };
}

/** Bộ CSS variable bo góc (dùng cho <style> inject và cho khung xem trước). */
export function radiusCssVariables(config: RadiusConfig): Record<string, string> {
    const steps = radiusSteps(config.base);
    const roles = resolveRadiusRoles(config);
    return {
        "--radius-base": `${steps.md}px`,
        "--radius-xs": `${steps.xs}px`,
        "--radius-sm": `${steps.sm}px`,
        "--radius-md": `${steps.md}px`,
        "--radius-lg": `${steps.lg}px`,
        "--radius-xl": `${steps.xl}px`,
        "--radius-2xl": `${steps["2xl"]}px`,
        "--radius-3xl": `${steps["3xl"]}px`,
        "--radius-4xl": `${steps["4xl"]}px`,
        "--radius-5xl": `${steps["5xl"]}px`,
        "--radius-pill": "999px",
        "--radius-control": `${roles.control}px`,
        "--radius-card": `${roles.card}px`,
        "--radius-card-inner": `${roles.inner}px`,
        "--radius-panel": `${roles.panel}px`,
    };
}

/**
 * CSS để inject vào <head>.
 * Dùng `:root:root` (specificity 0-2-0) để luôn thắng khối token mặc định
 * trong globals.css (`:root, [data-ui-version="1.0"]` chỉ 0-1-0), bất kể
 * thứ tự chèn stylesheet của Next.
 */
export function buildRadiusCssVars(config: RadiusConfig): string {
    const vars = radiusCssVariables(config);
    const body = Object.entries(vars)
        .map(([key, value]) => `${key}:${value}`)
        .join(";");
    return `:root:root{${body}}`;
}

/** Quy chuẩn bo góc theo thành phần, kèm giá trị px đang áp dụng. */
export interface RadiusGuidelineRow {
    element: string;
    token: string;
    value: string;
    rule: string;
}

export function radiusGuidelines(config: RadiusConfig): RadiusGuidelineRow[] {
    const roles = resolveRadiusRoles(config);
    return [
        {
            element: "Nhãn, chip, avatar, thanh tiến độ",
            token: "rounded-full",
            value: "Tròn hoàn toàn",
            rule: "Chỉ dùng pill cho phần tử nhỏ (cao ≤ 40px). Không dùng pill cho khối lớn.",
        },
        {
            element: "Nút, ô nhập, select, tab",
            token: "rounded-control",
            value: `${roles.control}px`,
            rule: "Cao 36–44px dùng đúng 1 bậc. Nút thấp hơn 32px giảm 1 bậc, nút lớn hơn 56px tăng 1 bậc.",
        },
        {
            element: "Card, item trong danh sách",
            token: "rounded-card",
            value: `${roles.card}px`,
            rule: "Mọi card cùng cấp phải cùng một bậc. Card lồng trong card dùng bậc nhỏ hơn.",
        },
        {
            element: "Panel, modal, drawer",
            token: "rounded-panel",
            value: `${roles.panel}px`,
            rule: "Khối càng lớn bo càng lớn, để tỉ lệ đường cong nhìn đồng đều.",
        },
        {
            element: "Khối con nằm trong card (ảnh, box)",
            token: "rounded-card-inner",
            value: `${roles.inner}px`,
            rule: "R_trong = max(0, R_ngoài − padding) để hai đường cong đồng tâm.",
        },
    ];
}

// =============================================================================
// Schemas & Parsers
// =============================================================================

const overrideSchema = z
    .union([z.number(), z.null()])
    .optional()
    .transform((value) => (typeof value === "number" ? Math.min(64, Math.max(0, value)) : null));

export const RadiusConfigSchema = z.object({
    presetId: z.string().trim().min(1).max(40).default("standard"),
    base: z.number().min(RADIUS_BASE_MIN).max(20).default(DEFAULT_RADIUS_CONFIG.base),
    control: overrideSchema,
    card: overrideSchema,
    panel: overrideSchema,
});

export function completeRadiusConfig(input: unknown): RadiusConfig {
    const parsed = RadiusConfigSchema.safeParse(input ?? {});
    if (!parsed.success) {
        return { ...DEFAULT_RADIUS_CONFIG };
    }
    const data = parsed.data;
    return {
        presetId: data.presetId || "custom",
        base: data.base,
        control: data.control ?? null,
        card: data.card ?? null,
        panel: data.panel ?? null,
    };
}

export function parseRadiusConfig(raw: string | null): RadiusConfig {
    if (!raw) return { ...DEFAULT_RADIUS_CONFIG };
    try {
        return completeRadiusConfig(JSON.parse(raw));
    } catch {
        return { ...DEFAULT_RADIUS_CONFIG };
    }
}
