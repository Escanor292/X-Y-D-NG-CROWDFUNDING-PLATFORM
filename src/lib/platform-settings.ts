import { prisma } from "@/lib/prisma";
import { normalizeGa4Id } from "@/lib/seo";

export const EKYC_ENABLED_KEY = "ekyc_enabled";
export const GA4_ID_KEY = "ga4_measurement_id";
export const SIMULATION_MODE_KEY = "simulation_mode";
export const GOONG_API_KEY = "goong_api_key";
export const GOONG_MAPTILES_KEY = "goong_maptiles_key";

export async function getPlatformSetting(key: string): Promise<string | null> {
  try {
    const row = await prisma.platform_settings.findUnique({ where: { key } });
    return row?.value ?? null;
  } catch (error) {
    console.warn("[PLATFORM SETTINGS READ]", error);
    return null;
  }
}

export async function setPlatformSetting(key: string, value: string) {
  const now = new Date();
  await prisma.platform_settings.upsert({
    where: { key },
    update: { value, updated_at: now },
    create: { key, value, updated_at: now },
  });
  return value;
}

export async function isEkycEnabled(): Promise<boolean> {
  const value = await getPlatformSetting(EKYC_ENABLED_KEY);
  if (value == null) return true;
  return value === "true";
}

export async function setEkycEnabled(enabled: boolean) {
  await setPlatformSetting(EKYC_ENABLED_KEY, enabled ? "true" : "false");
  return enabled;
}

export async function getGa4MeasurementId(): Promise<string | null> {
  return normalizeGa4Id(await getPlatformSetting(GA4_ID_KEY));
}

export async function setGa4MeasurementId(raw?: string | null) {
  const normalized = normalizeGa4Id(raw);
  await setPlatformSetting(GA4_ID_KEY, normalized || "");
  return normalized;
}

export async function isSimulationMode(): Promise<boolean> {
  return (await getPlatformSetting(SIMULATION_MODE_KEY)) === "true";
}

export async function setSimulationMode(enabled: boolean) {
  await setPlatformSetting(SIMULATION_MODE_KEY, enabled ? "true" : "false");
  return enabled;
}

export const SYSTEM_BANNER_KEY = "system_banner";

export type SystemBannerConfig = {
  enabled: boolean;
  message: string;
  href: string;
};

export function cleanBannerHref(value: string): string | null {
  const text = value.trim();
  if (!text) return "";
  if (text.startsWith("/") && !text.startsWith("//") && !text.includes("\\") && !text.includes(" ")) {
    return text.slice(0, 300);
  }
  try {
    const url = new URL(text);
    if (url.protocol === "https:" || url.protocol === "http:") return url.toString().slice(0, 300);
  } catch {
    return null;
  }
  return null;
}

export function prepareSystemBanner(input: { enabled: boolean; message: string; href: string }):
  | { ok: true; value: SystemBannerConfig }
  | { ok: false; error: string } {
  const href = cleanBannerHref(input.href || "");
  if (href === null) {
    return { ok: false, error: "Banner link must start with / or be an http(s) address." };
  }
  const message = String(input.message || "").replace(/\s+/g, " ").trim().slice(0, 240);
  if (input.enabled && !message) {
    return { ok: false, error: "Enter the banner text before turning it on." };
  }
  return { ok: true, value: { enabled: Boolean(input.enabled && message), message, href } };
}

export async function getSystemBanner(): Promise<SystemBannerConfig> {
  const raw = await getPlatformSetting(SYSTEM_BANNER_KEY);
  if (!raw) return { enabled: false, message: "", href: "" };
  try {
    const data = JSON.parse(raw) as { enabled?: unknown; message?: unknown; href?: unknown };
    const prepared = prepareSystemBanner({
      enabled: data.enabled === true,
      message: typeof data.message === "string" ? data.message : "",
      href: typeof data.href === "string" ? data.href : "",
    });
    return prepared.ok ? prepared.value : { enabled: false, message: "", href: "" };
  } catch {
    return { enabled: false, message: "", href: "" };
  }
}

export async function setSystemBanner(value: SystemBannerConfig) {
  await setPlatformSetting(SYSTEM_BANNER_KEY, JSON.stringify(value));
  return value;
}

export async function getGoongApiKey(): Promise<string | null> {
  return await getPlatformSetting(GOONG_API_KEY);
}

export async function setGoongApiKey(value: string) {
  await setPlatformSetting(GOONG_API_KEY, value);
  return value;
}

export async function getGoongMaptilesKey(): Promise<string | null> {
  return await getPlatformSetting(GOONG_MAPTILES_KEY);
}

export async function setGoongMaptilesKey(value: string) {
  await setPlatformSetting(GOONG_MAPTILES_KEY, value);
  return value;
}

export function ekycDisabledResponse() {
  return {
    error: "The system is using manual KYC. eKYC is temporarily off.",
    fallback: "manual" as const,
    ekycEnabled: false,
  };
}
