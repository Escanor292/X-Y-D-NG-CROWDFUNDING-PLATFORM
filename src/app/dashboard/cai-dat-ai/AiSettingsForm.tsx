"use client";

import { useState } from "react";
import { toast } from "sonner";
import { KeyRound, Loader2, RefreshCw, Save, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { SecretKeyInput } from "@/components/ui/secret-key-input";
import { useBrandName } from "@/i18n";
import type { AssistantModelOption } from "@/lib/assistant-models";
import type { AssistantProvider } from "@/lib/assistant-config";
import {
  USER_AI_PROVIDERS,
  type DailyAiUsage,
  type PublicUserAiSettings,
  type UserAiMode,
} from "@/lib/ai/user-ai-shared";

type PlatformInfo = { enabled: boolean; provider: string; model: string; hasApiKey: boolean };

type Props = {
  initial: PublicUserAiSettings;
  usage: DailyAiUsage;
  platform: PlatformInfo;
  suggestions: Record<AssistantProvider, AssistantModelOption[]>;
};

const DEFAULT_MODEL_HINT: Record<string, string> = {
  gemini: "gemini-2.5-flash",
  openai: "gpt-4o-mini",
  compatible: "llama-3.3-70b-versatile",
};

export default function AiSettingsForm({ initial, usage, platform, suggestions }: Props) {
  const brandName = useBrandName();
  const [mode, setMode] = useState<UserAiMode>(initial.mode);
  const [provider, setProvider] = useState(initial.provider);
  const [model, setModel] = useState(initial.model);
  const [baseUrl, setBaseUrl] = useState(initial.baseUrl);
  const [apiKey, setApiKey] = useState("");
  const [hasKey, setHasKey] = useState(initial.hasApiKey);
  const [keyHint, setKeyHint] = useState(initial.keyHint);
  const [today, setToday] = useState(usage);
  const [saving, setSaving] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [liveModels, setLiveModels] = useState<string[]>([]);

  const modelChoices = Array.from(
    new Set([model, ...liveModels, ...(suggestions[provider] || []).map((option) => option.id)]),
  ).filter(Boolean);

  const save = async () => {
    setSaving(true);
    try {
      const response = await fetch("/api/ai/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          provider,
          model,
          baseUrl,
          ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Không lưu được cài đặt AI.");
      const saved = data.settings as PublicUserAiSettings;
      setMode(saved.mode);
      setProvider(saved.provider);
      setModel(saved.model);
      setBaseUrl(saved.baseUrl);
      setHasKey(saved.hasApiKey);
      setKeyHint(saved.keyHint);
      setApiKey("");
      if (data.usage) setToday(data.usage as DailyAiUsage);
      toast.success("Đã lưu cài đặt AI.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không lưu được cài đặt AI.");
    } finally {
      setSaving(false);
    }
  };

  const loadModels = async () => {
    setLoadingModels(true);
    try {
      const response = await fetch("/api/ai/settings/models", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Không tải được danh sách model.");
      const list: string[] = Array.isArray(data.models) ? data.models : [];
      setLiveModels(list);
      if (list.length === 0) toast.error("Key này chưa trả về model nào dùng được.");
      else toast.success(`${list.length} model dùng được với key này.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không tải được danh sách model.");
    } finally {
      setLoadingModels(false);
    }
  };

  const clearKey = async () => {
    setSaving(true);
    try {
      const response = await fetch("/api/ai/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clearApiKey: true, mode: "platform" }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Không xoá được API key.");
      setHasKey(false);
      setKeyHint("");
      setMode("platform");
      toast.success("Đã xoá API key riêng. Tài khoản quay lại dùng AI nền tảng.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không xoá được API key.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="flex items-center gap-2 font-display text-2xl font-black text-ink">
          <Sparkles size={22} className="text-pgreen" /> AI cá nhân
        </h1>
        <p className="mt-1 text-sm text-muted">
          Chọn dùng AI của nền tảng (có hạn mức mỗi ngày) hoặc nhập API key riêng để dùng model bạn
          muốn, không tốn hạn mức chung.
        </p>
      </header>

      <section className="rounded-card border border-line bg-surface p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setMode("platform")}
            className={`rounded-card border p-4 text-left transition ${
              mode === "platform"
                ? "border-pgreen bg-pgreen/10 ring-2 ring-pgreen/25"
                : "border-line hover:bg-pgreen/5"
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-bold text-ink">
              <ShieldCheck size={16} className="text-pgreen" /> AI của nền tảng
            </div>
            <p className="mt-1 text-xs text-muted">
              Dùng key của {brandName}, model do Admin chọn.{" "}
              {today.unlimited ? (
                <>
                  Tài khoản Admin <strong>không giới hạn lượt</strong>.
                </>
              ) : (
                <>
                  Giới hạn <strong>{today.limit} lượt/ngày</strong> cho tài khoản của bạn.
                </>
              )}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setMode("personal")}
            className={`rounded-card border p-4 text-left transition ${
              mode === "personal"
                ? "border-pgreen bg-pgreen/10 ring-2 ring-pgreen/25"
                : "border-line hover:bg-pgreen/5"
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-bold text-ink">
              <KeyRound size={16} className="text-tblue" /> API key riêng
            </div>
            <p className="mt-1 text-xs text-muted">
              Tự trả phí theo key của bạn, tự chọn model, không bị hạn mức ngày của nền tảng.
            </p>
          </button>
        </div>

        <div className="mt-4 rounded-control bg-cream px-4 py-3 text-xs text-muted dark:bg-white/5">
          {mode === "personal" ? (
            <>
              Lời gọi AI của bạn đi thẳng tới nhà cung cấp bằng key riêng. Hạn mức ngày của nền tảng
              không bị trừ.
            </>
          ) : (
            <>
              {today.unlimited ? (
                <>
                  Tài khoản Admin dùng AI nền tảng <strong>không giới hạn lượt</strong>, đã dùng{" "}
                  <strong>{today.used}</strong> lượt hôm nay.
                </>
              ) : (
                <>
                  Hôm nay bạn đã dùng <strong>{today.used}</strong>/{today.limit} lượt, còn{" "}
                  <strong>{today.remaining}</strong> lượt. Hạn mức làm mới lúc 07:00 sáng mai (giờ
                  VN).
                </>
              )}{" "}
              {platform.hasApiKey ? (
                <>
                  Model nền tảng đang dùng: <strong>{platform.model}</strong>.
                </>
              ) : (
                <span className="text-rose-600">Nền tảng chưa có API key, hãy dùng key riêng.</span>
              )}
            </>
          )}
        </div>
      </section>

      {mode === "personal" && (
        <section className="space-y-4 rounded-card border border-line bg-surface p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-bold text-muted">
              Nhà cung cấp
              <select
                value={provider}
                onChange={(event) => {
                  setProvider(event.target.value as typeof provider);
                  setModel("");
                  setLiveModels([]);
                }}
                className="mt-1 w-full rounded-control border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink"
              >
                {USER_AI_PROVIDERS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-bold text-muted">
              Model
              <input
                list="user-ai-models"
                value={model}
                onChange={(event) => setModel(event.target.value)}
                placeholder={DEFAULT_MODEL_HINT[provider]}
                className="mt-1 w-full rounded-control border border-line bg-surface px-3 py-2 text-sm text-ink"
              />
              <datalist id="user-ai-models">
                {modelChoices.map((id) => (
                  <option key={id} value={id} />
                ))}
              </datalist>
            </label>
          </div>

          {provider === "compatible" && (
            <label className="block text-xs font-bold text-muted">
              Base URL
              <input
                value={baseUrl}
                onChange={(event) => setBaseUrl(event.target.value)}
                placeholder="https://api.groq.com/openai/v1"
                className="mt-1 w-full rounded-control border border-line bg-surface px-3 py-2 text-sm text-ink"
              />
              <span className="mt-1 block text-[0.6875rem] font-medium text-muted">
                Phải là https, hoặc http://localhost khi chạy model nội bộ.
              </span>
            </label>
          )}

          <label className="block text-xs font-bold text-muted">
            API key
            <SecretKeyInput
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              autoComplete="off"
              placeholder={hasKey ? `Đã lưu ${keyHint} — nhập key mới để thay` : "Dán API key của bạn"}
              className="mt-1 h-auto w-full rounded-control border border-line bg-surface px-3 py-2 text-sm text-ink"
            />
            <span className="mt-1 block text-[0.6875rem] font-medium text-muted">
              Key được mã hoá trước khi lưu và chỉ dùng cho các lời gọi AI của bạn.
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadModels}
              disabled={loadingModels || !hasKey}
              className="inline-flex items-center gap-1.5 rounded-control border border-line px-3 py-2 text-xs font-bold text-ink hover:bg-pgreen/5 disabled:opacity-60"
            >
              {loadingModels ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <RefreshCw size={14} />
              )}
              Tải danh sách model
            </button>
            {!hasKey && (
              <span className="text-[0.6875rem] font-medium text-muted">
                Lưu key ở dưới trước, rồi mới tải được danh sách.
              </span>
            )}
            {hasKey && (
              <button
                type="button"
                onClick={clearKey}
                disabled={saving}
                className="ml-auto inline-flex items-center gap-1.5 rounded-control px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 size={14} /> Xoá key đã lưu
              </button>
            )}
          </div>
        </section>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => save()}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-control bg-pgreen px-5 py-2.5 text-sm font-bold text-white hover:brightness-95 disabled:opacity-60"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          Lưu cài đặt
        </button>
      </div>
    </div>
  );
}
