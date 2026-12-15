"use client";

import { useState } from "react";
import { Check, Copy, Loader2, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import {
  QUICK_AI_TASKS,
  QUICK_AI_TASK_META,
  QUICK_AI_TONES,
  type QuickAiTask,
  type QuickAiTone,
} from "@/lib/ai/quick-assist";

type QuickAiWriterProps = {
  task: QuickAiTask;
  /** Nhận HTML hoặc văn bản thuần đã sinh, tuỳ theo task. */
  onApply?: (text: string) => void;
  defaultBrief?: string;
  defaultTitle?: string;
  label?: string;
  className?: string;
};

const TONE_LABEL: Record<QuickAiTone, string> = {
  friendly: "Gần gũi",
  professional: "Chuyên nghiệp",
  inspiring: "Truyền cảm hứng",
  concise: "Ngắn gọn",
};

export default function QuickAiWriter({
  task: initialTask,
  onApply,
  defaultBrief = "",
  defaultTitle = "",
  label = "AI viết giúp",
  className = "",
}: QuickAiWriterProps) {
  const [open, setOpen] = useState(false);
  const [task, setTask] = useState<QuickAiTask>(initialTask);
  const [title, setTitle] = useState(defaultTitle);
  const [brief, setBrief] = useState(defaultBrief);
  const [tone, setTone] = useState<QuickAiTone>("friendly");
  const [language, setLanguage] = useState<"vi" | "en">("vi");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const meta = QUICK_AI_TASK_META[task];

  const generate = async () => {
    // A title alone is enough input; both empty means the draft would be made up entirely.
    if (!brief.trim() && !title.trim()) {
      toast.error("Nhập tiêu đề hoặc vài ghi chú trước để AI có dữ liệu viết.");
      return;
    }
    setLoading(true);
    setCopied(false);
    try {
      const response = await fetch("/api/ai/writer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task, title, brief, tone, language }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Không tạo được nội dung.");
      setResult(String(data.text || ""));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không tạo được nội dung.");
    } finally {
      setLoading(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      toast.success("Đã copy nội dung.");
    } catch {
      toast.error("Trình duyệt không cho copy. Bôi đen rồi copy tay.");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 rounded-full border border-pgreen/30 bg-pgreen/10 px-3 py-1.5 text-xs font-bold text-pgreen transition hover:bg-pgreen/20 active:scale-95 ${className}`}
      >
        <Sparkles size={13} /> {label}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-ink/50 p-4 py-10"
          role="dialog"
          aria-modal="true"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-2xl rounded-panel bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-black text-ink">
                  <Sparkles size={18} className="text-pgreen" /> Trợ lý viết
                </h2>
                <p className="mt-1 text-xs text-muted">
                  AI soạn bản nháp từ ghi chú của bạn. Đọc lại và sửa trước khi đăng.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full p-2 text-muted hover:bg-pgreen/10 hover:text-ink"
                aria-label="Đóng"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-bold text-muted">
                Loại nội dung
                <select
                  value={task}
                  onChange={(event) => setTask(event.target.value as QuickAiTask)}
                  className="mt-1 w-full rounded-control border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink"
                >
                  {QUICK_AI_TASKS.map((id) => (
                    <option key={id} value={id}>
                      {QUICK_AI_TASK_META[id].label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold text-muted">
                Giọng văn
                <select
                  value={tone}
                  onChange={(event) => setTone(event.target.value as QuickAiTone)}
                  className="mt-1 w-full rounded-control border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink"
                >
                  {QUICK_AI_TONES.map((id) => (
                    <option key={id} value={id}>
                      {TONE_LABEL[id]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
              <label className="text-xs font-bold text-muted">
                Tiêu đề / chủ đề (không bắt buộc)
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={160}
                  placeholder={defaultTitle || "Ví dụ: Cập nhật tuần 3"}
                  className="mt-1 w-full rounded-control border border-line bg-surface px-3 py-2 text-sm text-ink"
                />
              </label>
              <label className="text-xs font-bold text-muted">
                Ngôn ngữ
                <select
                  value={language}
                  onChange={(event) => setLanguage(event.target.value === "en" ? "en" : "vi")}
                  className="mt-1 w-full rounded-control border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink"
                >
                  <option value="vi">Tiếng Việt</option>
                  <option value="en">English</option>
                </select>
              </label>
            </div>

            <label className="mt-3 block text-xs font-bold text-muted">
              Ghi chú cho AI
              <textarea
                value={brief}
                onChange={(event) => setBrief(event.target.value)}
                rows={4}
                maxLength={2400}
                placeholder={meta.placeholder}
                className="mt-1 w-full rounded-control border border-line bg-surface px-3 py-2 text-sm text-ink"
              />
              <span className="mt-1 block text-[0.6875rem] font-medium text-muted">{meta.hint}</span>
            </label>

            <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[0.6875rem] leading-relaxed text-amber-900">
              Lưu ý bảo vệ dữ liệu (Luật 91/2025/QH15): Nội dung sẽ được gửi qua nhà cung cấp AI bên thứ ba ở nước ngoài. Hệ thống tự động che email/SĐT/CCCD, tuy nhiên vui lòng <strong>không nhập số CCCD, mật khẩu, tài khoản ngân hàng hoặc hồ sơ bệnh án</strong>.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={generate}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-control bg-pgreen px-4 py-2.5 text-sm font-bold text-white transition hover:brightness-95 disabled:opacity-60"
              >
                {loading ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                {loading ? "Đang viết..." : result ? "Viết lại" : "Tạo nội dung"}
              </button>
              {result && (
                <button
                  type="button"
                  onClick={copy}
                  className="inline-flex items-center gap-1.5 rounded-control border border-line px-3 py-2.5 text-sm font-bold text-ink hover:bg-pgreen/5"
                >
                  {copied ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
                  Copy
                </button>
              )}
              {result && onApply && (
                <button
                  type="button"
                  onClick={() => {
                    onApply(result);
                    setOpen(false);
                    toast.success("Đã chèn vào nội dung. Xem lại trước khi đăng.");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-control bg-ink px-3 py-2.5 text-sm font-bold text-white hover:opacity-90"
                >
                  <Check size={15} /> Chèn vào bài
                </button>
              )}
            </div>

            {result && (
              <div className="mt-4">
                <div className="mb-1 text-[0.6875rem] font-bold uppercase tracking-wider text-muted">
                  Bản nháp {meta.html ? "(HTML)" : "(văn bản)"}
                </div>
                <textarea
                  value={result}
                  onChange={(event) => setResult(event.target.value)}
                  rows={10}
                  className="w-full rounded-control border border-line bg-cream px-3 py-2 font-mono text-xs text-ink dark:bg-white/5"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
