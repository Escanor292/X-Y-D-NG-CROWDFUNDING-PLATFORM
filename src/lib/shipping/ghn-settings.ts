import { getPlatformSetting, setPlatformSetting } from "@/lib/platform-settings";

/**
 * Cấu hình GHN lưu trong platform_settings (một dòng JSON).
 * Env GHN_API_TOKEN / GHN_SHOP_ID chỉ là giá trị dự phòng khi DB chưa có.
 */
export const GHN_SETTINGS_KEY = "ghn_settings";

export type GhnServiceType = "STANDARD" | "EXPRESS";

export type GhnSettings = {
  /** Bật thì mới gọi GHN thật; tắt là luôn dùng phí ước tính. */
  enabled: boolean;
  token: string;
  shopId: string;
  fromDistrictId: number;
  fromWardCode: string;
  fromName: string;
  fromPhone: string;
  fromAddress: string;
  serviceType: GhnServiceType;
  defaultWeightGrams: number;
  /** GHN lỗi hoặc chưa cấu hình thì vẫn cho đặt hàng với phí ước tính. */
  allowFallbackFee: boolean;
};

export const DEFAULT_GHN_SETTINGS: GhnSettings = {
  enabled: false,
  token: "",
  shopId: "",
  fromDistrictId: 1442,
  fromWardCode: "20101",
  fromName: "",
  fromPhone: "",
  fromAddress: "",
  serviceType: "STANDARD",
  defaultWeightGrams: 500,
  allowFallbackFee: true,
};

function toInt(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(parsed)));
}

export function normalizeGhnSettings(input: Partial<GhnSettings> | null | undefined): GhnSettings {
  const raw = input || {};
  const serviceType: GhnServiceType = raw.serviceType === "EXPRESS" ? "EXPRESS" : "STANDARD";
  return {
    enabled: raw.enabled === true,
    token: String(raw.token || "").trim().slice(0, 120),
    shopId: String(raw.shopId || "").trim().slice(0, 40),
    fromDistrictId: toInt(raw.fromDistrictId, DEFAULT_GHN_SETTINGS.fromDistrictId, 1, 99999),
    fromWardCode: String(raw.fromWardCode || DEFAULT_GHN_SETTINGS.fromWardCode).trim().slice(0, 20),
    fromName: String(raw.fromName || "").trim().slice(0, 120),
    fromPhone: String(raw.fromPhone || "").trim().slice(0, 30),
    fromAddress: String(raw.fromAddress || "").trim().slice(0, 240),
    serviceType,
    defaultWeightGrams: toInt(raw.defaultWeightGrams, DEFAULT_GHN_SETTINGS.defaultWeightGrams, 1, 50000),
    allowFallbackFee: raw.allowFallbackFee !== false,
  };
}

export function maskGhnToken(token: string): string {
  const value = String(token || "");
  if (!value) return "";
  if (value.length <= 8) return "••••";
  return `${value.slice(0, 4)}••••${value.slice(-4)}`;
}

/** Đọc cấu hình đã lưu, chưa trộn env. */
export async function readGhnSettings(): Promise<GhnSettings> {
  const raw = await getPlatformSetting(GHN_SETTINGS_KEY);
  if (!raw) return normalizeGhnSettings(DEFAULT_GHN_SETTINGS);
  try {
    return normalizeGhnSettings(JSON.parse(raw) as Partial<GhnSettings>);
  } catch {
    return normalizeGhnSettings(DEFAULT_GHN_SETTINGS);
  }
}

export async function saveGhnSettings(input: Partial<GhnSettings>): Promise<GhnSettings> {
  const next = normalizeGhnSettings(input);
  await setPlatformSetting(GHN_SETTINGS_KEY, JSON.stringify(next));
  return next;
}

export type GhnRuntimeConfig = {
  settings: GhnSettings;
  token: string;
  shopId: string;
  tokenSource: "database" | "environment" | "missing";
  /** Đủ token + shop id và đang bật thì mới gọi API thật. */
  usable: boolean;
};

export async function getGhnRuntimeConfig(): Promise<GhnRuntimeConfig> {
  const settings = await readGhnSettings();
  const envToken = (process.env.GHN_API_TOKEN || "").trim();
  const envShopId = (process.env.GHN_SHOP_ID || "").trim();
  const token = settings.token || envToken;
  const shopId = settings.shopId || envShopId;
  const tokenSource = settings.token ? "database" : envToken ? "environment" : "missing";
  return {
    settings,
    token,
    shopId,
    tokenSource,
    usable: Boolean(settings.enabled && token && shopId),
  };
}

export function ghnSettingsForClient(settings: GhnSettings, runtime: Pick<GhnRuntimeConfig, "tokenSource" | "usable">) {
  return {
    enabled: settings.enabled,
    shopId: settings.shopId,
    fromDistrictId: settings.fromDistrictId,
    fromWardCode: settings.fromWardCode,
    fromName: settings.fromName,
    fromPhone: settings.fromPhone,
    fromAddress: settings.fromAddress,
    serviceType: settings.serviceType,
    defaultWeightGrams: settings.defaultWeightGrams,
    allowFallbackFee: settings.allowFallbackFee,
    hasToken: Boolean(settings.token),
    tokenHint: maskGhnToken(settings.token),
    tokenSource: runtime.tokenSource,
    usable: runtime.usable,
  };
}

export type GhnSettingsClient = ReturnType<typeof ghnSettingsForClient>;
