import { getPlatformSetting, setPlatformSetting } from "@/lib/platform-settings";
import type { AssistantConfig } from "@/lib/assistant-config";

export const ASSISTANT_TOKEN_USAGE_KEY = "assistant_token_usage";

export type ModelSpecs = {
  contextWindow: number;
  maxOutputTokens: number;
  tpm: number;
  rpm: number;
  rpd: number;
  estimatedDailyTokenLimit: number;
};

const KNOWN_MODEL_SPECS: Record<string, Partial<ModelSpecs>> = {
  "gemini-3.1-flash-lite": {
    contextWindow: 1_048_576,
    maxOutputTokens: 8_192,
    tpm: 1_000_000,
    rpm: 30,
    rpd: 1_500,
    estimatedDailyTokenLimit: 15_000_000,
  },
  "gemini-2.5-flash": {
    contextWindow: 1_048_576,
    maxOutputTokens: 8_192,
    tpm: 1_000_000,
    rpm: 15,
    rpd: 1_500,
    estimatedDailyTokenLimit: 10_000_000,
  },
  "gemini-2.0-flash": {
    contextWindow: 1_048_576,
    maxOutputTokens: 8_192,
    tpm: 1_000_000,
    rpm: 15,
    rpd: 1_500,
    estimatedDailyTokenLimit: 10_000_000,
  },
  "gemini-1.5-flash": {
    contextWindow: 1_048_576,
    maxOutputTokens: 8_192,
    tpm: 1_000_000,
    rpm: 15,
    rpd: 1_500,
    estimatedDailyTokenLimit: 10_000_000,
  },
  "gemini-2.5-pro": {
    contextWindow: 2_097_152,
    maxOutputTokens: 8_192,
    tpm: 32_000,
    rpm: 2,
    rpd: 50,
    estimatedDailyTokenLimit: 2_000_000,
  },
  "gemini-1.5-pro": {
    contextWindow: 2_097_152,
    maxOutputTokens: 8_192,
    tpm: 32_000,
    rpm: 2,
    rpd: 50,
    estimatedDailyTokenLimit: 2_000_000,
  },
  "gpt-4o-mini": {
    contextWindow: 128_000,
    maxOutputTokens: 16_384,
    tpm: 200_000,
    rpm: 500,
    rpd: 10_000,
    estimatedDailyTokenLimit: 10_000_000,
  },
  "gpt-4o": {
    contextWindow: 128_000,
    maxOutputTokens: 4_096,
    tpm: 30_000,
    rpm: 500,
    rpd: 10_000,
    estimatedDailyTokenLimit: 5_000_000,
  },
  "gpt-4.1-mini": {
    contextWindow: 1_000_000,
    maxOutputTokens: 16_384,
    tpm: 200_000,
    rpm: 500,
    rpd: 10_000,
    estimatedDailyTokenLimit: 10_000_000,
  },
  "gpt-4.1": {
    contextWindow: 1_000_000,
    maxOutputTokens: 16_384,
    tpm: 100_000,
    rpm: 500,
    rpd: 10_000,
    estimatedDailyTokenLimit: 10_000_000,
  },
};

export function getModelSpecs(modelId: string, provider: "gemini" | "openai" | "compatible"): ModelSpecs {
  const matchedKey = Object.keys(KNOWN_MODEL_SPECS).find((k) => modelId.toLowerCase().includes(k.toLowerCase()));
  const known = matchedKey ? KNOWN_MODEL_SPECS[matchedKey] : {};

  if (provider === "gemini") {
    const isPro = modelId.toLowerCase().includes("pro");
    return {
      contextWindow: known?.contextWindow ?? (isPro ? 2_097_152 : 1_048_576),
      maxOutputTokens: known?.maxOutputTokens ?? 8_192,
      tpm: known?.tpm ?? (isPro ? 32_000 : 1_000_000),
      rpm: known?.rpm ?? (isPro ? 2 : 15),
      rpd: known?.rpd ?? (isPro ? 50 : 1_500),
      estimatedDailyTokenLimit: known?.estimatedDailyTokenLimit ?? (isPro ? 2_000_000 : 10_000_000),
    };
  }

  const isMini = modelId.toLowerCase().includes("mini");
  return {
    contextWindow: known?.contextWindow ?? 128_000,
    maxOutputTokens: known?.maxOutputTokens ?? (isMini ? 16_384 : 4_096),
    tpm: known?.tpm ?? (isMini ? 200_000 : 30_000),
    rpm: known?.rpm ?? 500,
    rpd: known?.rpd ?? 10_000,
    estimatedDailyTokenLimit: known?.estimatedDailyTokenLimit ?? (isMini ? 10_000_000 : 5_000_000),
  };
}

export type StoredModelUsage = {
  todayTokens: number;
  todayRequests: number;
  monthTokens: number;
  monthRequests: number;
  lastDate: string; // YYYY-MM-DD
  lastMonth: string; // YYYY-MM
};

export type StoredAssistantTokenUsage = {
  models: Record<string, StoredModelUsage>;
  updatedAt: string;
};

function getIsoDateStrings(now = new Date()) {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  return {
    today: `${y}-${m}-${d}`,
    thisMonth: `${y}-${m}`,
  };
}

export async function getStoredTokenUsage(): Promise<StoredAssistantTokenUsage> {
  const raw = await getPlatformSetting(ASSISTANT_TOKEN_USAGE_KEY);
  if (!raw) return { models: {}, updatedAt: new Date().toISOString() };
  try {
    const data = JSON.parse(raw) as StoredAssistantTokenUsage;
    return data && typeof data === "object" && data.models ? data : { models: {}, updatedAt: new Date().toISOString() };
  } catch {
    return { models: {}, updatedAt: new Date().toISOString() };
  }
}

export async function recordAssistantTokenUsage(modelId: string, tokens: number) {
  if (!modelId || tokens <= 0) return;
  try {
    const now = new Date();
    const { today, thisMonth } = getIsoDateStrings(now);
    const stored = await getStoredTokenUsage();
    const current = stored.models[modelId] || {
      todayTokens: 0,
      todayRequests: 0,
      monthTokens: 0,
      monthRequests: 0,
      lastDate: today,
      lastMonth: thisMonth,
    };

    // Auto reset if new day / new month
    const isNewDay = current.lastDate !== today;
    const isNewMonth = current.lastMonth !== thisMonth;

    const nextTodayTokens = isNewDay ? tokens : current.todayTokens + tokens;
    const nextTodayRequests = isNewDay ? 1 : current.todayRequests + 1;
    const nextMonthTokens = isNewMonth ? tokens : current.monthTokens + tokens;
    const nextMonthRequests = isNewMonth ? 1 : current.monthRequests + 1;

    stored.models[modelId] = {
      todayTokens: nextTodayTokens,
      todayRequests: nextTodayRequests,
      monthTokens: nextMonthTokens,
      monthRequests: nextMonthRequests,
      lastDate: today,
      lastMonth: thisMonth,
    };
    stored.updatedAt = now.toISOString();

    await setPlatformSetting(ASSISTANT_TOKEN_USAGE_KEY, JSON.stringify(stored));
  } catch (error) {
    console.warn("[RECORD_TOKEN_USAGE]", error);
  }
}

export type ModelQuotaInfo = {
  id: string;
  provider: "gemini" | "openai" | "compatible";
  roles: string[];
  contextWindow: number;
  maxOutputTokens: number;
  tpm: number;
  rpm: number;
  rpd: number;
  estimatedDailyTokenLimit: number;
  usedTodayTokens: number;
  usedTodayRequests: number;
  remainingTodayTokens: number;
  remainingTodayRequests: number;
  usedMonthTokens: number;
  usedMonthRequests: number;
};

export type QuotaResetInfo = {
  daily: {
    hoursLeft: number;
    minutesLeft: number;
    resetTimeFormatted: string;
    textVi: string;
    textEn: string;
  };
  monthly: {
    daysLeft: number;
    resetDateFormatted: string;
    textVi: string;
    textEn: string;
  };
};

export type AssistantQuotaReport = {
  reset: QuotaResetInfo;
  models: ModelQuotaInfo[];
  totalTodayTokens: number;
  totalTodayRequests: number;
  totalMonthTokens: number;
  totalMonthRequests: number;
};

export function calculateQuotaResetTimers(now = new Date()): QuotaResetInfo {
  // Midnight UTC calculation (standard for Gemini & OpenAI rate resets)
  const nextMidnightUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
  const msDaily = Math.max(0, nextMidnightUtc.getTime() - now.getTime());
  const hoursLeft = Math.floor(msDaily / (1000 * 60 * 60));
  const minutesLeft = Math.floor((msDaily % (1000 * 60 * 60)) / (1000 * 60));

  // Vietnam time representation (UTC+7 -> 07:00 AM)
  const vnResetHourStr = "07:00 sáng mai (giờ VN)";

  // First day of next month
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0);
  const msMonthly = Math.max(0, nextMonth.getTime() - now.getTime());
  const daysLeft = Math.max(1, Math.ceil(msMonthly / (1000 * 60 * 60 * 24)));

  const nextMonthFormatted = `01/${String(nextMonth.getMonth() + 1).padStart(2, "0")}/${nextMonth.getFullYear()}`;

  return {
    daily: {
      hoursLeft,
      minutesLeft,
      resetTimeFormatted: vnResetHourStr,
      textVi: `${hoursLeft} giờ ${minutesLeft} phút nữa (${vnResetHourStr})`,
      textEn: `${hoursLeft}h ${minutesLeft}m left (00:00 UTC / 07:00 ICT)`,
    },
    monthly: {
      daysLeft,
      resetDateFormatted: nextMonthFormatted,
      textVi: `${daysLeft} ngày nữa (${nextMonthFormatted})`,
      textEn: `${daysLeft} days left (${nextMonthFormatted})`,
    },
  };
}

export async function getAssistantQuotaReport(
  config: AssistantConfig,
  extraModelIds: string[] = [],
): Promise<AssistantQuotaReport> {
  const now = new Date();
  const { today, thisMonth } = getIsoDateStrings(now);
  const stored = await getStoredTokenUsage();
  const reset = calculateQuotaResetTimers(now);

  const rolesMap: Record<string, string[]> = {};
  const addRole = (m: string, role: string) => {
    if (!m) return;
    rolesMap[m] = rolesMap[m] || [];
    if (!rolesMap[m].includes(role)) rolesMap[m].push(role);
  };

  addRole(config.model, "Mặc định hệ thống");
  if (config.platformModel) addRole(config.platformModel, "Trợ lý nền tảng (Lá xanh)");
  if (config.quickModel) addRole(config.quickModel, "Hỏi nhanh (Giọt nước)");

  // Gather unique model IDs
  const allIds = Array.from(
    new Set([
      config.model,
      config.platformModel,
      config.quickModel,
      ...extraModelIds,
    ].filter(Boolean)),
  );

  let totalTodayTokens = 0;
  let totalTodayRequests = 0;
  let totalMonthTokens = 0;
  let totalMonthRequests = 0;

  const models: ModelQuotaInfo[] = allIds.map((id) => {
    const specs = getModelSpecs(id, config.provider);
    const usage = stored.models[id];

    const isSameDay = usage?.lastDate === today;
    const isSameMonth = usage?.lastMonth === thisMonth;

    const usedTodayTokens = isSameDay ? usage.todayTokens : 0;
    const usedTodayRequests = isSameDay ? usage.todayRequests : 0;
    const usedMonthTokens = isSameMonth ? usage.monthTokens : 0;
    const usedMonthRequests = isSameMonth ? usage.monthRequests : 0;

    totalTodayTokens += usedTodayTokens;
    totalTodayRequests += usedTodayRequests;
    totalMonthTokens += usedMonthTokens;
    totalMonthRequests += usedMonthRequests;

    const remainingTodayTokens = Math.max(0, specs.estimatedDailyTokenLimit - usedTodayTokens);
    const remainingTodayRequests = Math.max(0, specs.rpd - usedTodayRequests);

    return {
      id,
      provider: config.provider,
      roles: rolesMap[id] || [],
      contextWindow: specs.contextWindow,
      maxOutputTokens: specs.maxOutputTokens,
      tpm: specs.tpm,
      rpm: specs.rpm,
      rpd: specs.rpd,
      estimatedDailyTokenLimit: specs.estimatedDailyTokenLimit,
      usedTodayTokens,
      usedTodayRequests,
      remainingTodayTokens,
      remainingTodayRequests,
      usedMonthTokens,
      usedMonthRequests,
    };
  });

  return {
    reset,
    models,
    totalTodayTokens,
    totalTodayRequests,
    totalMonthTokens,
    totalMonthRequests,
  };
}
