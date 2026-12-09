import { readIntegrationSettings } from "@/lib/integration-settings";

export async function arePlatformAssistantWidgetsEnabled() {
  const settings = await readIntegrationSettings();
  const baseUrl = (settings.aiBsPublicUrl || process.env.AI_BS_PUBLIC_URL || "https://ai-bs.vercel.app").replace(/\/$/, "");
  try {
    const response = await fetch(`${baseUrl}/api/public/platform-widgets`, {
      cache: "no-store",
      headers: { accept: "application/json" },
    });
    const payload = await response.json().catch(() => ({ enabled: true }));
    return payload?.enabled !== false;
  } catch {
    return true;
  }
}
