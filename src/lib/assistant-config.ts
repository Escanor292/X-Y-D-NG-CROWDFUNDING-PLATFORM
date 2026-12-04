import { getPlatformSetting, setPlatformSetting } from "@/lib/platform-settings";

export const ASSISTANT_CONFIG_KEY = "assistant_config";

export type AssistantProvider = "gemini" | "openai" | "compatible";

export type AssistantScope = "platform" | "quick";

export type AssistantConfig = {
  enabled: boolean;
  platformEnabled: boolean;
  quickEnabled: boolean;
  provider: AssistantProvider;
  model: string;
  /** Model riêng cho trợ lý nền tảng; rỗng nghĩa là dùng `model`. */
  platformModel: string;
  /** Model riêng cho widget trợ lý nhanh; rỗng nghĩa là dùng `model`. */
  quickModel: string;
  apiKey: string;
  baseUrl: string;
  systemPrompt: string;
  /** Ảnh đại diện tuỳ chỉnh (URL https hoặc đường dẫn nội bộ); rỗng là logo mặc định. */
  platformAvatar: string;
  quickAvatar: string;
};

const PROVIDERS: AssistantProvider[] = ["gemini", "openai", "compatible"];

export function defaultAssistantModel(provider: AssistantProvider) {
  return provider === "gemini" ? "gemini-3.1-flash-lite" : "gpt-4o-mini";
}

export function emptyAssistantConfig(): AssistantConfig {
  return {
    enabled: true,
    platformEnabled: true,
    quickEnabled: true,
    provider: "gemini",
    model: defaultAssistantModel("gemini"),
    platformModel: "",
    quickModel: "",
    apiKey: "",
    baseUrl: "",
    systemPrompt: "",
    platformAvatar: "",
    quickAvatar: "",
  };
}

function cleanModel(value: unknown, provider: AssistantProvider) {
  const model = typeof value === "string" ? value.trim() : "";
  if (!/^[A-Za-z0-9._:/-]{1,80}$/.test(model)) return defaultAssistantModel(provider);
  return model;
}

function cleanOptionalModel(value: unknown, provider: AssistantProvider) {
  const model = typeof value === "string" ? value.trim() : "";
  if (!model) return "";
  return cleanModel(model, provider);
}

/** Ảnh đại diện: rỗng, URL https, hoặc đường dẫn nội bộ bắt đầu bằng một dấu /. */
function cleanAvatar(value: unknown) {
  const raw = typeof value === "string" ? value.trim().slice(0, 500) : "";
  if (!raw) return "";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

function cleanBaseUrl(value: unknown) {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return "";
    return url.toString().replace(/\/$/, "");
  } catch {
    return "";
  }
}

export function normalizeAssistantConfig(value: unknown, previous?: AssistantConfig): AssistantConfig {
  const base = previous || emptyAssistantConfig();
  const input = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const provider = PROVIDERS.includes(input.provider as AssistantProvider)
    ? (input.provider as AssistantProvider)
    : base.provider;
  const typedKey = typeof input.apiKey === "string" ? input.apiKey.trim() : "";
  return {
    enabled: typeof input.enabled === "boolean" ? input.enabled : base.enabled,
    platformEnabled: typeof input.platformEnabled === "boolean" ? input.platformEnabled : base.platformEnabled,
    quickEnabled: typeof input.quickEnabled === "boolean" ? input.quickEnabled : base.quickEnabled,
    provider,
    model: input.model === undefined ? (provider === base.provider ? base.model : defaultAssistantModel(provider)) : cleanModel(input.model, provider),
    platformModel: input.platformModel === undefined ? base.platformModel : cleanOptionalModel(input.platformModel, provider),
    quickModel: input.quickModel === undefined ? base.quickModel : cleanOptionalModel(input.quickModel, provider),
    apiKey: typedKey ? typedKey.slice(0, 400) : base.apiKey,
    baseUrl: input.baseUrl === undefined ? base.baseUrl : cleanBaseUrl(input.baseUrl),
    systemPrompt: typeof input.systemPrompt === "string" ? input.systemPrompt.slice(0, 4000) : base.systemPrompt,
    platformAvatar: input.platformAvatar === undefined ? base.platformAvatar : cleanAvatar(input.platformAvatar),
    quickAvatar: input.quickAvatar === undefined ? base.quickAvatar : cleanAvatar(input.quickAvatar),
  };
}

/** Model đang có hiệu lực cho một trợ lý cụ thể. */
export function assistantModelFor(config: AssistantConfig, scope: AssistantScope) {
  const specific = scope === "quick" ? config.quickModel : config.platformModel;
  return specific || config.model;
}

/** Bản config đã thay `model` bằng model riêng của trợ lý được gọi. */
export function withAssistantScope(config: AssistantConfig, scope: AssistantScope): AssistantConfig {
  return { ...config, model: assistantModelFor(config, scope) };
}

export async function getAssistantConfig(): Promise<AssistantConfig> {
  const raw = await getPlatformSetting(ASSISTANT_CONFIG_KEY);
  if (!raw) return emptyAssistantConfig();
  try {
    return normalizeAssistantConfig(JSON.parse(raw), emptyAssistantConfig());
  } catch {
    return emptyAssistantConfig();
  }
}

export async function saveAssistantConfig(patch: unknown, options?: { clearApiKey?: boolean }) {
  const current = await getAssistantConfig();
  const next = normalizeAssistantConfig(patch, current);
  if (options?.clearApiKey) next.apiKey = "";
  await setPlatformSetting(ASSISTANT_CONFIG_KEY, JSON.stringify(next));
  return next;
}

export function assistantKeySource(config: AssistantConfig) {
  if (config.apiKey) return "stored" as const;
  if (config.provider === "gemini" && process.env.GEMINI_API_KEY) return "env" as const;
  if (config.provider !== "gemini" && process.env.OPENAI_API_KEY) return "env" as const;
  return "missing" as const;
}

export function resolveAssistantKey(config: AssistantConfig) {
  if (config.apiKey) return config.apiKey;
  if (config.provider === "gemini") return process.env.GEMINI_API_KEY || "";
  return process.env.OPENAI_API_KEY || "";
}

export function publicAssistantView(config: AssistantConfig) {
  const source = assistantKeySource(config);
  return {
    enabled: config.enabled,
    platformEnabled: config.platformEnabled,
    quickEnabled: config.quickEnabled,
    provider: config.provider,
    model: config.model,
    platformModel: config.platformModel,
    quickModel: config.quickModel,
    platformAvatar: config.platformAvatar,
    quickAvatar: config.quickAvatar,
    baseUrl: config.baseUrl,
    systemPrompt: config.systemPrompt,
    hasApiKey: source !== "missing",
    keySource: source,
    keyHint: config.apiKey ? `••••${config.apiKey.slice(-4)}` : "",
  };
}
