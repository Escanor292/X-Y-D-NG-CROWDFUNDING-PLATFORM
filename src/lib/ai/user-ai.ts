import crypto from "node:crypto";
import { getPlatformSetting, setPlatformSetting } from "@/lib/platform-settings";
import { defaultAssistantModel, type AssistantConfig } from "@/lib/assistant-config";
import {
  aiDailyLimit,
  canConsumeDailyUsage,
  isUnlimitedDailyLimit,
  emptyUserAiSettings,
  normalizeUserAiSettings,
  readDailyUsage,
  utcDayString,
  type DailyAiUsage,
  type UserAiSettings,
} from "@/lib/ai/user-ai-shared";

/**
 * Server-only storage for the per-account AI settings. The key is encrypted with
 * AES-256-GCM before it touches the database, so a settings dump cannot be used
 * to spend someone's credits.
 */

const CONFIG_PREFIX = "user_ai_config:";
const USAGE_PREFIX = "ai_daily_usage:";

export class UserAiSettingsError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function encryptionKey() {
  const secret =
    process.env.APP_ENCRYPTION_KEY ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.DATABASE_URL ||
    (process.env.NODE_ENV === "production" ? "" : "tutefund-local-development");
  if (!secret) {
    throw new Error("Missing encryption secret in production.");
  }
  return crypto.createHash("sha256").update(`tutefund-user-ai:${secret}`).digest();
}

export function encryptUserAiKey(plain: string): string {
  if (!plain) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [
    "v1",
    iv.toString("base64"),
    cipher.getAuthTag().toString("base64"),
    encrypted.toString("base64"),
  ].join(":");
}

export function decryptUserAiKey(stored: string): string {
  if (!stored) return "";
  const parts = stored.split(":");
  if (parts.length !== 4 || parts[0] !== "v1") return "";
  try {
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      Buffer.from(parts[1], "base64"),
    );
    decipher.setAuthTag(Buffer.from(parts[2], "base64"));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(parts[3], "base64")),
      decipher.final(),
    ]).toString("utf8");
    return plain;
  } catch {
    return "";
  }
}

export async function getUserAiSettings(userId: string): Promise<UserAiSettings> {
  if (!userId) return emptyUserAiSettings();
  const raw = await getPlatformSetting(CONFIG_PREFIX + userId);
  if (!raw) return emptyUserAiSettings();
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    const apiKey = typeof data.apiKey === "string" ? decryptUserAiKey(data.apiKey) : "";
    return normalizeUserAiSettings({ ...data, apiKey }, emptyUserAiSettings());
  } catch {
    return emptyUserAiSettings();
  }
}

export async function saveUserAiSettings(
  userId: string,
  patch: unknown,
  options?: { clearApiKey?: boolean },
): Promise<UserAiSettings> {
  const current = await getUserAiSettings(userId);
  const next = normalizeUserAiSettings(patch, current);
  if (options?.clearApiKey) next.apiKey = "";
  if (!next.model) next.model = defaultAssistantModel(next.provider);

  if (next.mode === "personal") {
    if (!next.apiKey) {
      throw new UserAiSettingsError("Hãy nhập API key trước khi chọn dùng AI của riêng bạn.");
    }
    if (next.provider === "compatible" && !next.baseUrl) {
      throw new UserAiSettingsError(
        "Provider OpenAI-compatible cần Base URL đầy đủ (ví dụ https://api.groq.com/openai/v1).",
      );
    }
  }

  const stored = { ...next, apiKey: encryptUserAiKey(next.apiKey) };
  await setPlatformSetting(CONFIG_PREFIX + userId, JSON.stringify(stored));
  return next;
}

/** Config cho lời gọi AI khi tài khoản dùng key riêng; null khi còn dùng key nền tảng. */
export function personalAssistantConfig(
  platform: AssistantConfig,
  settings: UserAiSettings,
): AssistantConfig | null {
  if (settings.mode !== "personal" || !settings.apiKey) return null;
  return {
    ...platform,
    provider: settings.provider,
    model: settings.model || defaultAssistantModel(settings.provider),
    baseUrl: settings.baseUrl,
    apiKey: settings.apiKey,
  };
}

export async function getDailyAiUsage(
  userId: string,
  role?: string | null,
  isAdmin = false,
): Promise<DailyAiUsage> {
  const rawLimit = aiDailyLimit(role, isAdmin);
  const unlimited = isUnlimitedDailyLimit(rawLimit);
  const today = utcDayString();
  const raw = await getPlatformSetting(USAGE_PREFIX + userId);
  const used = readDailyUsage(raw, today);
  // JSON không mã hoá được Infinity, nên chế độ không giới hạn gửi 0 kèm cờ unlimited.
  return {
    date: today,
    used,
    limit: unlimited ? 0 : rawLimit,
    remaining: unlimited ? 0 : Math.max(0, rawLimit - used),
    unlimited,
  };
}

export async function consumeDailyAiUsage(
  userId: string,
  role?: string | null,
  isAdmin = false,
): Promise<DailyAiUsage & { allowed: boolean }> {
  const state = await getDailyAiUsage(userId, role, isAdmin);
  // Admin không bị giới hạn: không cần kiểm tra và không ghi thêm bộ đếm.
  if (state.unlimited) return { ...state, allowed: true };
  const check = canConsumeDailyUsage(state.used, state.limit);
  if (!check.allowed) return { ...state, allowed: false };
  const nextUsed = state.used + 1;
  await setPlatformSetting(
    USAGE_PREFIX + userId,
    JSON.stringify({ date: state.date, used: nextUsed }),
  );
  return { ...state, used: nextUsed, allowed: true, remaining: Math.max(0, state.limit - nextUsed) };
}
