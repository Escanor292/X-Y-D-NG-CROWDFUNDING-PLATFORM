"use client";

import { useEffect, useState } from "react";
import {
  Leaf,
  Loader2,
  Clock,
  Calendar,
  Sparkles,
  Zap,
  Activity,
  Gauge,
  RefreshCw,
  Cpu,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SecretKeyInput } from "@/components/ui/secret-key-input";
import { ASSISTANT_MODEL_SUGGESTIONS } from "@/lib/assistant-models";
import type { AssistantQuotaReport } from "@/lib/assistant-token-quota";

type Provider = "gemini" | "openai" | "compatible";

const PROMPT_PRESETS = [
  {
    id: "witty",
    title: "🦸♂️ Hài hước & Tung hứng",
    desc: "Biết đùa theo người dùng, chào siêu nhân, xưng hô dí dỏm, thân thiện.",
    prompt: `Phong cách: Hài hước, thông minh và cực kỳ thân thiện.
- Khi người dùng trêu đùa ('tôi là siêu nhân', 'tôi là tỷ phú'), hãy vui vẻ tung hứng dí dỏm ('Chào siêu nhân! 🦸♂️ Hôm nay có nhiệm vụ giải cứu thế giới nào không, hay ghé ủng hộ một chiến dịch cộng đồng cùng tụi mình nhé? ✨').
- Giọng văn tự nhiên, có chút hài hước duyên dáng, dùng emoji sinh động.
- Sau khi tung hứng, khéo léo giới thiệu các dự án sáng tạo và chiến dịch trên nền tảng.`,
  },
  {
    id: "genz",
    title: "⚡ Gen Z Năng động",
    desc: "Xưng hô mình - bạn, ngôn ngữ trẻ trung, cổ vũ tinh thần sáng tạo sinh viên.",
    prompt: `Phong cách: Bạn đồng hành Gen Z siêu năng động của sinh viên ĐH Lạc Hồng.
- Xưng hô 'mình - bạn', giọng văn gần gũi, ấm áp, cởi mở như bạn thân.
- Luôn cổ vũ tinh thần khởi nghiệp trẻ, các đồ án nghiên cứu, board game và nghệ thuật sáng tạo.`,
  },
  {
    id: "mentor",
    title: "🎯 Cố vấn Gọi vốn",
    desc: "Tư vấn cho Creator cách viết bài gây quỹ, định giá quà tặng và tìm Backer.",
    prompt: `Phong cách: Chuyên gia cố vấn chiến lược gây quỹ cộng đồng.
- Hướng dẫn các Creator cách xây dựng câu chuyện chiến dịch thu hút và tối ưu phần thưởng (Rewards).
- Phân biệt rõ dòng tiền từ thiện (Nhóm A) vs bán hàng pre-order (Nhóm B).`,
  },
  {
    id: "legal",
    title: "⚖️ Pháp lý & Minh bạch",
    desc: "Tập trung giải thích chính sách, NĐ 93, Luật BVDLCN 91/2025/QH15 & NĐ 356/2025/NĐ-CP, thuế cá nhân.",
    prompt: `Phong cách: Chuyên viên tư vấn pháp lý và minh bạch tài chính.
- Giải thích chuẩn xác về Quỹ Escrow giữ hộ 7 ngày, quy chế sàn TMĐT và Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 (Nghị định 356/2025/NĐ-CP).
- Trả lời khách quan, rõ ràng, giúp người dùng an tâm tuyệt đối về sự minh bạch.`,
  },
  {
    id: "cskh",
    title: "🤝 Chuẩn mực CSKH",
    desc: "Lịch sự, nhã nhặn, giải đáp thắc mắc về đơn hàng, tài khoản và quy định.",
    prompt: `Phong cách: Nhân viên hỗ trợ khách hàng chuyên nghiệp, tận tâm và ân cần.
- Giải thích ngắn gọn, súc tích về cách ủng hộ, quy trình hoàn tiền và tra cứu vận đơn Giao Hàng Nhanh (GHN).`,
  },
];

function ModelPicker({
  label,
  hint,
  value,
  fallback,
  choices,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  fallback: string;
  choices: string[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="rounded-2xl border border-gray-100 p-3">
      <p className="text-xs font-bold uppercase tracking-wider text-gray-400">{label}</p>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 h-10 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-800"
      >
        <option value="">Same as default ({fallback})</option>
        {value && !choices.includes(value) && <option value={value}>{value}</option>}
        {choices.map((id) => (
          <option key={id} value={id}>{id}</option>
        ))}
      </select>
      <p className="mt-1 text-[0.6875rem] text-gray-500">{hint}</p>
    </div>
  );
}

function QuotaLine({ modelId, quota }: { modelId: string; quota: AssistantQuotaReport | null }) {
  if (!modelId) return null;
  const item = quota?.models.find((entry) => entry.id === modelId);
  if (!item) {
    return <p className="mt-2 text-[0.6875rem] text-gray-400">Chưa có số liệu hạn mức cho model này.</p>;
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-slate-50 px-2.5 py-1.5 text-[0.6875rem] leading-relaxed text-gray-600">
      <span>
        Còn <strong className="text-emerald-700">{item.remainingTodayTokens.toLocaleString()}</strong> token hôm nay
      </span>
      <span>
        Còn <strong className="text-emerald-700">{item.remainingTodayRequests.toLocaleString()}</strong>/{item.rpd.toLocaleString()} lượt
      </span>
      {quota?.reset.daily && (
        <span>
          Reset sau{" "}
          <strong>{quota.reset.daily.hoursLeft} giờ {quota.reset.daily.minutesLeft} phút</strong>
        </span>
      )}
      {quota?.reset.monthly && (
        <span>
          Chu kỳ tháng còn <strong>{quota.reset.monthly.daysLeft} ngày</strong>
        </span>
      )}
    </div>
  );
}

function AvatarPicker({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Upload failed");
      onChange(data.url || data.secure_url || "");
      toast.success("Image uploaded");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-gray-100 p-3">
      <p className="text-xs font-bold uppercase tracking-wider text-gray-400">{label}</p>
      <div className="mt-2 flex items-start gap-3">
        <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
          {value ? (
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-[0.625rem] font-bold uppercase text-gray-400">Logo</span>
          )}
        </span>
        <div className="flex-1 space-y-2">
          <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://… or /images/…" className="h-10" />
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex h-9 cursor-pointer items-center rounded-xl border border-gray-200 px-3 text-xs font-semibold text-gray-700 transition hover:bg-gray-50">
              {busy ? "Uploading…" : "Upload image"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void upload(file);
                  event.target.value = "";
                }}
              />
            </label>
            <Button type="button" variant="outline" className="h-9 px-3 text-xs" onClick={() => onChange("")}>
              Use default logo
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

type AssistantView = {
  enabled: boolean;
  platformEnabled: boolean;
  quickEnabled: boolean;
  provider: Provider;
  model: string;
  platformModel: string;
  quickModel: string;
  platformAvatar: string;
  quickAvatar: string;
  baseUrl: string;
  systemPrompt: string;
  hasApiKey: boolean;
  keySource: "stored" | "env" | "missing";
  keyHint: string;
  storedApiKey?: string;
};

const EMPTY: AssistantView = {
  enabled: true,
  platformEnabled: true,
  quickEnabled: true,
  provider: "gemini",
  model: "gemini-3.1-flash-lite",
  platformModel: "",
  quickModel: "",
  platformAvatar: "",
  quickAvatar: "",
  baseUrl: "",
  systemPrompt: "",
  hasApiKey: false,
  keySource: "missing",
  keyHint: "",
};

function Toggle({
  on,
  disabled,
  onClick,
  label,
}: {
  on: boolean;
  disabled?: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={on}
      className="flex items-center justify-between gap-4 rounded-2xl border border-gray-100 px-4 py-3 text-left"
    >
      <span className="text-sm font-semibold text-gray-800">{label}</span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-emerald-600" : "bg-gray-300"}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${on ? "left-6" : "left-1"}`} />
      </span>
    </button>
  );
}

export default function AdminChatbotPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [view, setView] = useState<AssistantView>(EMPTY);
  const [apiKey, setApiKey] = useState("");
  const [preview, setPreview] = useState("");
  const [liveModels, setLiveModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [quotaReport, setQuotaReport] = useState<AssistantQuotaReport | null>(null);
  const [loadingQuota, setLoadingQuota] = useState(false);

  const apply = (data: AssistantView) => {
    setView({
      ...EMPTY,
      ...data,
      provider: data.provider || "gemini",
    });
    setApiKey(data.storedApiKey || "");
  };

  const loadQuota = async () => {
    setLoadingQuota(true);
    try {
      const res = await fetch("/api/admin/chatbot/quota", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.models) {
        setQuotaReport(data);
      }
    } catch {
      // ignore
    } finally {
      setLoadingQuota(false);
    }
  };

  useEffect(() => {
    fetch("/api/admin/chatbot")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load chatbot");
        apply(data);
      })
      .catch((error: Error) => toast.error(error.message))
      .finally(() => setLoading(false));

    loadQuota();
  }, []);

  const payload = () => ({
    enabled: view.enabled,
    platformEnabled: view.platformEnabled,
    quickEnabled: view.quickEnabled,
    provider: view.provider,
    model: view.model,
    platformModel: view.platformModel,
    quickModel: view.quickModel,
    platformAvatar: view.platformAvatar,
    quickAvatar: view.quickAvatar,
    baseUrl: view.baseUrl,
    systemPrompt: view.systemPrompt,
    ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
  });

  const save = async (extra?: { clearApiKey?: boolean }) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/chatbot", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload(), ...extra }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      apply(data);
      void loadQuota();
      toast.success("Chatbot settings saved");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const modelChoices = Array.from(
    new Set([
      view.model,
      ...liveModels,
      ...(ASSISTANT_MODEL_SUGGESTIONS[view.provider] || []).map((option) => option.id),
    ]),
  ).filter(Boolean);

  const loadModels = async () => {
    setLoadingModels(true);
    try {
      const params = new URLSearchParams({ provider: view.provider, baseUrl: view.baseUrl });
      const res = await fetch(`/api/admin/chatbot/models?${params.toString()}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not load models");
      const list: string[] = Array.isArray(data.models) ? data.models : [];
      setLiveModels(list);
      if (list.length === 0) toast.error("The key returned no usable models");
      else toast.success(`${list.length} models available for this key`);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoadingModels(false);
    }
  };

  const test = async () => {
    setTesting(true);
    setPreview("");
    try {
      const res = await fetch("/api/admin/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload()),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Model did not respond");
      setPreview(data.preview || "");
      void loadQuota();
      toast.success("Model replied");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setTesting(false);
    }
  };

  const sourceLabel = view.keySource === "stored" ? "Using the key stored in the database" : view.keySource === "env" ? "Using the key from environment variables" : "No API key yet";

  return (
    <div className="min-h-screen bg-slate-50/50 px-6 py-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1 text-[0.625rem] font-black uppercase tracking-widest text-gray-500">
            <Leaf size={12} /> Chatbot
          </div>
          <h1 className="text-4xl font-black tracking-tight text-gray-900">Manage assistant</h1>
          <p className="mt-2 text-gray-500">Turn on the leaf and water-drop icons, choose a model, and add an API key. The key is stored only in the database, not in git.</p>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 text-gray-400"><Loader2 className="h-5 w-5 animate-spin" /> Loading...</div>
        ) : (
          <>
            <div className="space-y-3 rounded-4xl border border-gray-100 bg-white p-8 shadow-sm">
              <Toggle label="Turn chatbot on" on={view.enabled} onClick={() => setView({ ...view, enabled: !view.enabled })} />
              <Toggle label="Platform assistant (leaf)" on={view.platformEnabled} onClick={() => setView({ ...view, platformEnabled: !view.platformEnabled })} />
              <Toggle label="Quick ask (droplet)" on={view.quickEnabled} onClick={() => setView({ ...view, quickEnabled: !view.quickEnabled })} />
            </div>

            <div className="space-y-4 rounded-4xl border border-gray-100 bg-white p-8 shadow-sm">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <div className="text-lg font-black text-gray-900">API key của nhà cung cấp</div>
              </div>
              <p className="text-xs text-gray-500">
                Dán khoá API trước, bấm lưu, rồi mới chọn model ở khối bên dưới. Khoá chỉ nằm trong cơ sở dữ liệu, không ghi vào git.
              </p>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                Supplier
                <select
                  value={view.provider}
                  onChange={(e) => setView({ ...view, provider: e.target.value as Provider })}
                  className="mt-2 h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold normal-case tracking-normal text-gray-800"
                >
                  <option value="gemini">Google Gemini</option>
                  <option value="openai">OpenAI</option>
                  <option value="compatible">OpenAI-compatible (HTTPS)</option>
                </select>
              </label>
              {view.provider === "compatible" && (
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                  Base URL
                  <Input className="mt-2 h-11 normal-case tracking-normal" value={view.baseUrl} onChange={(e) => setView({ ...view, baseUrl: e.target.value })} placeholder="https://..." />
                </label>
              )}
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                API key
                <div className="mt-2">
                  <SecretKeyInput
                    className="h-11 normal-case tracking-normal"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={view.keyHint ? `Keep the current key ${view.keyHint}` : "Paste API key"}
                  />
                </div>
              </label>
              <p className="text-xs text-gray-500">{sourceLabel}{view.keyHint ? ` · ${view.keyHint}` : ""}. Leave the key field blank to keep the saved key.</p>
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => save()} disabled={saving} className="h-11 bg-emerald-700 hover:bg-emerald-800">
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
                  Lưu API key
                </Button>
                <Button type="button" variant="outline" onClick={test} disabled={testing} className="h-11">
                  {testing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Try the model
                </Button>
                <Button type="button" variant="outline" onClick={() => save({ clearApiKey: true })} disabled={saving} className="h-11">
                  Delete the saved key
                </Button>
              </div>
              {preview ? <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{preview}</p> : null}
            </div>

            <div className="space-y-4 rounded-4xl border border-gray-100 bg-white p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Cpu className="h-5 w-5 text-emerald-600" />
                    <div className="text-lg font-black text-gray-900">Model cho từng chatbot</div>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    Mỗi icon có thể dùng một model riêng; để trống thì lấy model mặc định. Hạn mức còn lại và mốc reset hiển thị ngay dưới ô chọn.
                  </p>
                </div>
                <Button type="button" variant="outline" onClick={loadModels} disabled={loadingModels || !view.hasApiKey} className="h-9 px-3 text-xs">
                  {loadingModels ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <RefreshCw className="mr-1 h-3 w-3" />}
                  {liveModels.length ? "Refresh model list" : "Load models from my key"}
                </Button>
              </div>

              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                Model mặc định (dùng cho cả hai icon nếu không chọn riêng)
                <select
                  value={view.model}
                  onChange={(e) => setView({ ...view, model: e.target.value })}
                  className="mt-2 h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold normal-case tracking-normal text-gray-800"
                >
                  {!modelChoices.includes(view.model) && <option value={view.model}>{view.model}</option>}
                  {modelChoices.map((id) => (
                    <option key={id} value={id}>{id}</option>
                  ))}
                </select>
              </label>
              <QuotaLine modelId={view.model} quota={quotaReport} />
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                Hoặc gõ tay model ID
                <Input className="mt-2 h-11 normal-case tracking-normal" value={view.model} onChange={(e) => setView({ ...view, model: e.target.value })} placeholder="gemini-3.1-flash-lite" />
              </label>
              <p className="text-xs text-gray-500">
                {liveModels.length
                  ? `${liveModels.length} models available for the saved key. Pick one above or paste any model ID.`
                  : "Load the model list to see every model your key can use, then pick one. A typed ID always overrides the list."}
              </p>

              <div className="space-y-3 rounded-2xl bg-slate-50/70 p-3">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Model riêng cho từng icon (tuỳ chọn)</p>
                <div>
                  <ModelPicker
                    label="Platform assistant (leaf)"
                    hint="The leaf support widget on every page, and the grounded AI answers it returns."
                    value={view.platformModel}
                    fallback={view.model}
                    choices={modelChoices}
                    onChange={(value) => setView({ ...view, platformModel: value })}
                  />
                  <QuotaLine modelId={view.platformModel || view.model} quota={quotaReport} />
                </div>
                <div>
                  <ModelPicker
                    label="Quick ask (droplet)"
                    hint="Used by the droplet widget and by the AI writing helpers inside campaign, product, blog and project forms."
                    value={view.quickModel}
                    fallback={view.model}
                    choices={modelChoices}
                    onChange={(value) => setView({ ...view, quickModel: value })}
                  />
                  <QuotaLine modelId={view.quickModel || view.model} quota={quotaReport} />
                </div>
                <p className="text-[0.6875rem] text-gray-500">Để "Same as default" ở cả hai nếu muốn một model dùng chung cho mọi icon.</p>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Mẫu tính cách AI (Prompt Presets)
                    </label>
                    <p className="text-[0.6875rem] text-gray-400">
                      Bấm chọn một mẫu bên dưới để nạp nhanh, sau đó bạn có thể tự do gõ sửa thêm/bớt câu từ tùy ý.
                    </p>
                  </div>
                  {view.systemPrompt && (
                    <button
                      type="button"
                      onClick={() => setView({ ...view, systemPrompt: "" })}
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Xóa trắng (về mặc định)
                    </button>
                  )}
                </div>

                {/* Lưới 5 mẫu tính cách bấm chọn nhanh */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {PROMPT_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setView({ ...view, systemPrompt: preset.prompt });
                        toast.success(`Đã nạp mẫu: ${preset.title}`);
                      }}
                      className="group flex flex-col rounded-xl border border-gray-200 bg-white p-3 text-left transition hover:border-emerald-500 hover:bg-emerald-50/50 hover:shadow-xs"
                    >
                      <span className="text-xs font-bold text-gray-900 group-hover:text-emerald-700">
                        {preset.title}
                      </span>
                      <span className="mt-1 line-clamp-2 text-[0.6875rem] leading-snug text-gray-500">
                        {preset.desc}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Ô tự do chỉnh sửa nội dung Prompt */}
                <div className="mt-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                    Chỉ dẫn hệ thống tùy chỉnh (Admin có thể tự gõ thêm bất kỳ yêu cầu nào)
                  </label>
                  <textarea
                    value={view.systemPrompt}
                    onChange={(e) => setView({ ...view, systemPrompt: e.target.value })}
                    rows={7}
                    placeholder="Hồ sơ nền tảng đã được tự động bảo lưu. Bạn có thể gõ thêm bất kỳ phong cách nào bạn muốn..."
                    className="mt-2 w-full rounded-2xl border border-gray-200 bg-white p-3.5 text-sm leading-relaxed text-gray-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button onClick={() => save()} disabled={saving} className="h-11 bg-emerald-700 hover:bg-emerald-800">
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
                  Lưu model
                </Button>
                <Button type="button" variant="outline" onClick={() => void loadQuota()} disabled={loadingQuota} className="h-11">
                  <RefreshCw className={`mr-2 h-4 w-4 ${loadingQuota ? "animate-spin" : ""}`} />
                  Cập nhật hạn mức
                </Button>
              </div>
            </div>

            {/* Khối hiển thị Token Quota & Reset Countdown */}
            <div className="space-y-6 rounded-4xl border border-gray-100 bg-white p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-emerald-600" />
                    <h2 className="text-lg font-black text-gray-900">Hạn mức Token & Thời gian Reset</h2>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    Theo dõi lượng token khả dụng của từng model AI và đếm ngược thời gian làm mới hạn mức theo chuẩn UTC / giờ Việt Nam.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={loadQuota}
                  disabled={loadingQuota}
                  className="h-9 px-3 text-xs font-semibold text-gray-700"
                >
                  <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loadingQuota ? "animate-spin text-emerald-600" : ""}`} />
                  {loadingQuota ? "Đang tính toán…" : "Cập nhật số liệu"}
                </Button>
              </div>

              {/* 2 Thẻ đếm ngược thời gian Reset */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/70 to-white p-4">
                  <div className="flex items-center gap-2 text-emerald-800">
                    <Clock className="h-4 w-4 text-emerald-600" />
                    <span className="text-xs font-bold uppercase tracking-wider">Làm mới hạn mức ngày (Daily Reset)</span>
                  </div>
                  <div className="mt-2 text-2xl font-black tracking-tight text-emerald-950">
                    {quotaReport?.reset.daily.hoursLeft ?? 0} giờ {quotaReport?.reset.daily.minutesLeft ?? 0} phút nữa
                  </div>
                  <p className="mt-1 text-xs text-emerald-700">
                    Reset lúc <span className="font-semibold">{quotaReport?.reset.daily.resetTimeFormatted || "07:00 sáng mai (giờ VN)"}</span> (00:00 UTC)
                  </p>
                  <p className="mt-2 text-[0.6875rem] text-gray-500">
                    Làm mới toàn bộ số lượt gọi tối đa trong ngày (RPD) và hạn mức token hàng ngày.
                  </p>
                </div>

                <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/70 to-white p-4">
                  <div className="flex items-center gap-2 text-blue-800">
                    <Calendar className="h-4 w-4 text-blue-600" />
                    <span className="text-xs font-bold uppercase tracking-wider">Làm mới chu kỳ tháng (Monthly Reset)</span>
                  </div>
                  <div className="mt-2 text-2xl font-black tracking-tight text-blue-950">
                    {quotaReport?.reset.monthly.daysLeft ?? 0} ngày nữa
                  </div>
                  <p className="mt-1 text-xs text-blue-700">
                    Reset vào ngày <span className="font-semibold">{quotaReport?.reset.monthly.resetDateFormatted || "01 tháng sau"}</span>
                  </p>
                  <p className="mt-2 text-[0.6875rem] text-gray-500">
                    Làm mới hạn mức tín dụng tài khoản hoặc chu kỳ hạn mức theo tháng của nhà cung cấp AI.
                  </p>
                </div>
              </div>

              {/* Thống kê tổng token đã sử dụng */}
              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-3 sm:grid-cols-4">
                <div>
                  <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-gray-400">Token dùng hôm nay</p>
                  <p className="mt-1 text-base font-black text-gray-800">
                    {quotaReport?.totalTodayTokens.toLocaleString() ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-gray-400">Lượt gọi hôm nay</p>
                  <p className="mt-1 text-base font-black text-gray-800">
                    {quotaReport?.totalTodayRequests.toLocaleString() ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-gray-400">Token dùng tháng này</p>
                  <p className="mt-1 text-base font-black text-gray-800">
                    {quotaReport?.totalMonthTokens.toLocaleString() ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-[0.6875rem] font-bold uppercase tracking-wider text-gray-400">Lượt gọi tháng này</p>
                  <p className="mt-1 text-base font-black text-gray-800">
                    {quotaReport?.totalMonthRequests.toLocaleString() ?? 0}
                  </p>
                </div>
              </div>

              {/* Chi tiết từng Model */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Chi tiết hạn mức & Token từng Model
                  </span>
                  <span className="text-xs text-gray-500">
                    {quotaReport?.models.length ?? 0} model trong cấu hình
                  </span>
                </div>

                <div className="grid gap-3">
                  {quotaReport?.models.map((item) => {
                    const usagePercent = item.estimatedDailyTokenLimit > 0
                      ? Math.min(100, Math.round((item.usedTodayTokens / item.estimatedDailyTokenLimit) * 100))
                      : 0;
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-gray-100 bg-white p-4 transition hover:border-emerald-200 hover:shadow-sm"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-sm font-bold text-gray-900">{item.id}</span>
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[0.625rem] font-bold uppercase text-slate-600">
                                {item.provider}
                              </span>
                              {item.roles.map((role) => (
                                <span
                                  key={role}
                                  className="rounded-full bg-emerald-100 px-2 py-0.5 text-[0.625rem] font-bold text-emerald-800"
                                >
                                  {role}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="text-right text-xs">
                            <span className="text-gray-400">Đã dùng: </span>
                            <span className="font-bold text-gray-800">{item.usedTodayTokens.toLocaleString()} tokens</span>
                            <span className="text-gray-400"> ({item.usedTodayRequests} req)</span>
                          </div>
                        </div>

                        {/* Thanh đo Token còn lại trong ngày */}
                        <div className="mt-3">
                          <div className="flex justify-between text-xs">
                            <span className="text-gray-500">
                              Còn lại hôm nay: <strong className="text-emerald-700">{item.remainingTodayTokens.toLocaleString()}</strong> tokens
                            </span>
                            <span className="font-semibold text-gray-600">
                              {item.remainingTodayRequests.toLocaleString()} / {item.rpd.toLocaleString()} req/ngày
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                              style={{ width: `${Math.max(1, usagePercent)}%` }}
                            />
                          </div>
                        </div>

                        {/* Thông số kỹ thuật của Model */}
                        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-gray-50 pt-2.5 text-[0.6875rem] text-gray-600 sm:grid-cols-4">
                          <div>
                            <span className="text-gray-400">Cửa sổ ngữ cảnh:</span>{" "}
                            <strong className="text-gray-800">{item.contextWindow.toLocaleString()} tokens</strong>
                          </div>
                          <div>
                            <span className="text-gray-400">Token xuất tối đa:</span>{" "}
                            <strong className="text-gray-800">{item.maxOutputTokens.toLocaleString()} tokens</strong>
                          </div>
                          <div>
                            <span className="text-gray-400">Tốc độ phút:</span>{" "}
                            <strong className="text-gray-800">{item.tpm.toLocaleString()} TPM</strong> ({item.rpm} RPM)
                          </div>
                          <div>
                            <span className="text-gray-400">Dùng tháng này:</span>{" "}
                            <strong className="text-gray-800">{item.usedMonthTokens.toLocaleString()} tokens</strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-4xl border border-gray-100 bg-white p-8 shadow-sm">
              <div className="text-lg font-black text-gray-900">Ảnh cho hai icon AI</div>
              <p className="text-sm text-gray-500">Tuỳ chỉnh logo lá và giọt nước. Để trống để dùng logo mặc định.</p>
              <div className="grid gap-3 md:grid-cols-2">
                <AvatarPicker
                  label="Platform assistant (leaf)"
                  value={view.platformAvatar}
                  onChange={(value) => setView({ ...view, platformAvatar: value })}
                />
                <AvatarPicker
                  label="Quick ask (droplet)"
                  value={view.quickAvatar}
                  onChange={(value) => setView({ ...view, quickAvatar: value })}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
