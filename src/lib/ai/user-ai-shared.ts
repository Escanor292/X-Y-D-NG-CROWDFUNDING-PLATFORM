import type { AssistantProvider } from "@/lib/assistant-config";

/**
 * Per-account AI preferences. A member either uses the platform key (with a daily
 * allowance) or brings their own provider key, in which case the platform quota
 * does not apply.
 *
 * This module stays free of Node/Prisma imports so the settings form can share
 * the same types and defaults.
 */

export type UserAiMode = "platform" | "personal";

export type UserAiSettings = {
  mode: UserAiMode;
  provider: AssistantProvider;
  /** Rỗng nghĩa là dùng model mặc định của nhà cung cấp. */
  model: string;
  /** Chỉ cần cho provider "compatible". */
  baseUrl: string;
  /** Khoá gốc khi đọc/ghi trong bộ nhớ; luôn được mã hoá trước khi lưu. */
  apiKey: string;
};

export type PublicUserAiSettings = {
  mode: UserAiMode;
  provider: AssistantProvider;
  model: string;
  baseUrl: string;
  hasApiKey: boolean;
  keyHint: string;
};

export const USER_AI_PROVIDERS: { id: AssistantProvider; label: string }[] = [
  { id: "gemini", label: "Google Gemini (AI Studio)" },
  { id: "openai", label: "OpenAI" },
  { id: "compatible", label: "OpenAI-compatible (Groq, OpenRouter, Ollama…)" },
];

/**
 * Số lượt gọi AI nền tảng mỗi tài khoản được dùng trong một ngày.
 * Admin không bị giới hạn lượt.
 */
export const AI_DAILY_LIMITS = {
  MEMBER: 15,
  CREATOR: 60,
  ADMIN: Number.POSITIVE_INFINITY,
} as const;

export function aiDailyLimit(role?: string | null, isAdmin = false): number {
  if (isAdmin || role === "ADMIN") return AI_DAILY_LIMITS.ADMIN;
  if (role === "CREATOR") return AI_DAILY_LIMITS.CREATOR;
  return AI_DAILY_LIMITS.MEMBER;
}

/** Admin dùng mức không giới hạn; mọi vai trò khác có hạn mức số lượt. */
export function isUnlimitedDailyLimit(limit: number): boolean {
  return !Number.isFinite(limit);
}

/** Số lượt AI nền tảng đã dùng hôm nay của một tài khoản. */
export type DailyAiUsage = {
  date: string;
  used: number;
  limit: number;
  remaining: number;
  /** Admin không có hạn mức; khi đó limit/remaining = 0 và cờ này bật. */
  unlimited: boolean;
};

export function emptyUserAiSettings(): UserAiSettings {
  return { mode: "platform", provider: "gemini", model: "", baseUrl: "", apiKey: "" };
}

const PROVIDER_IDS = new Set<string>(["gemini", "openai", "compatible"]);
const MODEL_PATTERN = /^[A-Za-z0-9._:/-]{1,80}$/;

/** https, hoặc http cho máy chủ nội bộ (Ollama/LM Studio) trên localhost. */
export function cleanUserAiBaseUrl(value: unknown): string {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return "";
  try {
    const url = new URL(raw);
    const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol !== "https:" && !(url.protocol === "http:" && isLocal)) return "";
    return url.toString().replace(/\/$/, "");
  } catch {
    return "";
  }
}

export function normalizeUserAiSettings(value: unknown, previous?: UserAiSettings): UserAiSettings {
  const base = previous || emptyUserAiSettings();
  const input = value && typeof value === "object" ? (value as Record<string, unknown>) : {};

  const mode: UserAiMode =
    input.mode === "personal" || input.mode === "platform" ? input.mode : base.mode;

  const provider: AssistantProvider =
    typeof input.provider === "string" && PROVIDER_IDS.has(input.provider)
      ? (input.provider as AssistantProvider)
      : base.provider;

  const typedModel = typeof input.model === "string" ? input.model.trim() : "";
  const model =
    input.model === undefined ? base.model : MODEL_PATTERN.test(typedModel) ? typedModel : "";

  const baseUrl = input.baseUrl === undefined ? base.baseUrl : cleanUserAiBaseUrl(input.baseUrl);

  // An empty field keeps the saved key, the same way the admin form does.
  const typedKey = typeof input.apiKey === "string" ? input.apiKey.trim() : "";
  const apiKey = typedKey ? typedKey.slice(0, 400) : base.apiKey;

  return { mode, provider, model, baseUrl, apiKey };
}

export function publicUserAiSettings(settings: UserAiSettings): PublicUserAiSettings {
  return {
    mode: settings.mode,
    provider: settings.provider,
    model: settings.model,
    baseUrl: settings.baseUrl,
    hasApiKey: Boolean(settings.apiKey),
    keyHint: settings.apiKey ? `••••${settings.apiKey.slice(-4)}` : "",
  };
}

export function utcDayString(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Đọc số lượt đã dùng hôm nay; dữ liệu của ngày khác được coi là 0. */
export function readDailyUsage(raw: string | null | undefined, today = utcDayString()): number {
  if (!raw) return 0;
  try {
    const data = JSON.parse(raw) as { date?: unknown; used?: unknown };
    if (data?.date !== today) return 0;
    const used = Number(data?.used);
    return Number.isFinite(used) && used > 0 ? Math.floor(used) : 0;
  } catch {
    return 0;
  }
}

export function canConsumeDailyUsage(used: number, limit: number) {
  const safeUsed = Math.max(0, Math.floor(used));
  return {
    allowed: safeUsed < limit,
    used: safeUsed,
    limit,
    remaining: Math.max(0, limit - safeUsed),
  };
}

/** Nhãn giờ đặt lại hạn mức: nửa đêm UTC = 07:00 sáng giờ Việt Nam. */
export function dailyResetLabel(): string {
  return "07:00 sáng mai (giờ VN)";
}
