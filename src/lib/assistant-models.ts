import type { AssistantProvider } from "@/lib/assistant-config";

export type AssistantModelOption = { id: string; label: string };

/** Gợi ý sẵn khi chưa tải được danh sách từ nhà cung cấp. */
export const ASSISTANT_MODEL_SUGGESTIONS: Record<AssistantProvider, AssistantModelOption[]> = {
  gemini: [
    { id: "gemini-3.1-flash-lite", label: "Gemini 3.1 Flash Lite — nhanh, chi phí thấp" },
    { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash" },
    { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro" },
    { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
  ],
  openai: [
    { id: "gpt-4o-mini", label: "GPT-4o mini — nhanh, chi phí thấp" },
    { id: "gpt-4o", label: "GPT-4o" },
    { id: "gpt-4.1-mini", label: "GPT-4.1 mini" },
    { id: "gpt-4.1", label: "GPT-4.1" },
  ],
  compatible: [],
};

export class AssistantModelsError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

const GEMINI_MODELS_URL = "https://generativelanguage.googleapis.com/v1beta/models";

/** Lấy danh sách model mà API key thực sự dùng được (đã lọc model không sinh văn bản). */
export async function listAssistantModels(
  provider: AssistantProvider,
  apiKey: string,
  baseUrl: string,
  signal?: AbortSignal,
): Promise<string[]> {
  if (!apiKey) throw new AssistantModelsError("Chưa có API key để tải danh sách model.", 400);

  if (provider === "gemini") {
    const response = await fetch(`${GEMINI_MODELS_URL}?key=${encodeURIComponent(apiKey)}&pageSize=200`, { cache: "no-store", signal });
    if (response.status === 401 || response.status === 403) throw new AssistantModelsError("API key không được chấp nhận.", 401);
    if (!response.ok) throw new AssistantModelsError("Không tải được danh sách model từ Google.", 502);
    const payload = await response.json().catch(() => ({}));
    const models = Array.isArray(payload?.models) ? payload.models : [];
    return models
      .filter((model: { supportedGenerationMethods?: unknown }) => {
        const methods = model?.supportedGenerationMethods;
        return !Array.isArray(methods) || methods.includes("generateContent");
      })
      .map((model: { name?: unknown }) => (typeof model?.name === "string" ? model.name.replace(/^models\//, "") : ""))
      .filter((id: string) => id.length > 0)
      .sort();
  }

  const base = (provider === "compatible" ? baseUrl : "https://api.openai.com/v1").replace(/\/$/, "");
  if (!base) throw new AssistantModelsError("Cần Base URL để tải danh sách model.", 400);
  const response = await fetch(`${base}/models`, {
    cache: "no-store",
    signal,
    headers: { authorization: `Bearer ${apiKey}`, accept: "application/json" },
  });
  if (response.status === 401 || response.status === 403) throw new AssistantModelsError("API key không được chấp nhận.", 401);
  if (!response.ok) throw new AssistantModelsError("Không tải được danh sách model từ nhà cung cấp.", 502);
  const payload = await response.json().catch(() => ({}));
  const models = Array.isArray(payload?.data) ? payload.data : [];
  return models
    .map((model: { id?: unknown }) => (typeof model?.id === "string" ? model.id : ""))
    .filter((id: string) => id.length > 0)
    .sort();
}
