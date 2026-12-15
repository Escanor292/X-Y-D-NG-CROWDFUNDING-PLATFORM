"use client";

import { useRef, useState, type ReactNode } from "react";
import { ImagePlus, Loader2, Sparkles, Wand2, X } from "lucide-react";
import { toast } from "sonner";
import { parseProductDraft } from "@/lib/ai/quick-assist";

type AiImageFillProps = {
  /** Ảnh sản phẩm đã lưu (URL Cloudinary) — ảnh đầu tiên là ảnh bìa. */
  images: string[];
  onImagesChange: (images: string[]) => void;
  /** Nội dung hiện tại của form, dùng làm ngữ cảnh khi sửa. */
  title: string;
  description: string;
  /** Nhận bản nháp AI vừa viết để đổ vào form. */
  onDraft: (draft: { title: string; description: string }) => void;
  /** Xoá trắng các ô nội dung để người dùng tự viết. */
  onClear: () => void;
  /** Nút AI dùng chung đặt cùng khối, để form chỉ có một chỗ AI. */
  actions?: ReactNode;
  className?: string;
};

const MAX_IMAGES = 6;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

async function loadImageElement(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Không đọc được ảnh."));
    image.src = src;
  });
}

/** Thu nhỏ ảnh trong trình duyệt để gửi cho model: tối đa 1200px, JPEG. */
async function prepareImage(file: File) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImageElement(objectUrl);
    const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Trình duyệt không xử lý được ảnh.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function AiImageFill({
  images,
  onImagesChange,
  title,
  description,
  onDraft,
  onClear,
  actions,
  className = "",
}: AiImageFillProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"uploading" | "reading" | "refining" | null>(null);
  const [request, setRequest] = useState("");
  const [error, setError] = useState("");
  const [lastImage, setLastImage] = useState<string | null>(null);

  const readImage = async (dataUrl: string) => {
    setBusy("reading");
    setError("");
    try {
      const response = await fetch("/api/ai/writer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "product-from-image",
          title,
          language: "vi",
          image: { mimeType: "image/jpeg", data: dataUrl.split(",")[1] || "" },
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "AI chưa đọc được ảnh.");
      const draft = parseProductDraft(String(data.text || ""));
      if (!draft.description && !draft.title) throw new Error("AI chưa nhận ra sản phẩm trong ảnh.");
      onDraft({ title: draft.title || title, description: draft.description || description });
      toast.success("Đã điền nội dung từ ảnh. Sửa lại nếu cần.");
    } catch (policyError) {
      const message = policyError instanceof Error ? policyError.message : "AI chưa đọc được ảnh.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(null);
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      toast.error("Chỉ nhận ảnh JPG, PNG hoặc WEBP.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      toast.error("Ảnh tối đa 5MB.");
      return;
    }
    if (images.length >= MAX_IMAGES) {
      toast.error(`Tối đa ${MAX_IMAGES} ảnh.`);
      return;
    }

    setBusy("uploading");
    try {
      const dataUrl = await prepareImage(file);
      setLastImage(dataUrl);

      const formData = new FormData();
      formData.append("file", file);
      try {
        const upload = await fetch("/api/upload", { method: "POST", body: formData });
        const uploaded = await upload.json().catch(() => ({}));
        const url = uploaded.secure_url || uploaded.url;
        if (!upload.ok || !url) throw new Error(uploaded.error || "Tải ảnh lên thất bại.");
        onImagesChange([...images, url]);
      } catch (uploadError) {
        toast.error(
          uploadError instanceof Error
            ? `Chưa lưu được ảnh: ${uploadError.message}`
            : "Chưa lưu được ảnh lên hệ thống.",
        );
      }

      await readImage(dataUrl);
    } catch (prepareError) {
      const message = prepareError instanceof Error ? prepareError.message : "Không đọc được ảnh.";
      setError(message);
      toast.error(message);
      setBusy(null);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const refine = async () => {
    if (!request.trim()) {
      toast.error("Nhập yêu cầu chỉnh sửa trước, ví dụ: ngắn hơn, thêm lợi ích.");
      return;
    }
    setBusy("refining");
    setError("");
    try {
      const response = await fetch("/api/ai/writer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "refine",
          title,
          current: description,
          brief: request,
          language: "vi",
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Chưa sửa được nội dung.");
      const text = String(data.text || "").trim();
      if (!text) throw new Error("AI không trả về nội dung nào.");
      onDraft({ title, description: text });
      setRequest("");
      toast.success("Đã sửa theo yêu cầu của bạn.");
    } catch (refineError) {
      const message = refineError instanceof Error ? refineError.message : "Chưa sửa được nội dung.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(null);
    }
  };

  const removeImage = (url: string) => {
    onImagesChange(images.filter((item) => item !== url));
  };

  const clearAll = () => {
    setRequest("");
    setError("");
    onClear();
    toast.success("Đã xoá nội dung để bạn tự viết.");
  };

  const reading = busy === "reading" || busy === "uploading";

  return (
    <div className={`rounded-card border border-pgreen/25 bg-pgreen/5 p-4 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
            <Sparkles size={15} className="text-pgreen" /> Ảnh sản phẩm &amp; nội dung AI
          </h3>
          <p className="mt-1 text-xs text-muted">
            Tải ảnh lên, AI đọc ảnh rồi tự điền tên và mô tả bên dưới. Muốn đổi thì nhập yêu cầu ở ô bên dưới.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {actions}
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 text-[0.6875rem] font-bold text-muted hover:border-rose-300 hover:text-rose-600"
            title="Xoá trắng tên và mô tả để tự viết"
          >
            <X size={13} /> Xoá nội dung
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {images.map((url, index) => (
          <div key={`${url}-${index}`} className="group relative h-20 w-20 overflow-hidden rounded-control border border-line bg-surface">
            <img src={url} alt={`Ảnh sản phẩm ${index + 1}`} className="h-full w-full object-cover" />
            {index === 0 && (
              <span className="absolute bottom-0 left-0 right-0 bg-ink/70 py-0.5 text-center text-[0.5625rem] font-bold uppercase tracking-wide text-white">
                Ảnh bìa
              </span>
            )}
            <button
              type="button"
              onClick={() => removeImage(url)}
              className="absolute right-1 top-1 rounded-full bg-surface/90 p-0.5 text-muted opacity-0 transition group-hover:opacity-100 hover:text-rose-600"
              aria-label={`Xoá ảnh ${index + 1}`}
            >
              <X size={12} />
            </button>
          </div>
        ))}

        {images.length < MAX_IMAGES && (
          <button
            type="button"
            onClick={() => !busy && fileInputRef.current?.click()}
            disabled={Boolean(busy)}
            className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-control border-2 border-dashed border-pgreen/40 bg-surface/60 text-pgreen transition hover:border-pgreen hover:bg-surface disabled:opacity-60"
          >
            {reading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
            <span className="text-[0.625rem] font-bold">{reading ? "Đang đọc" : "Thêm ảnh"}</span>
          </button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => void handleFile(event.target.files?.[0])}
        />
      </div>

      {reading && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-pgreen">
          <Loader2 size={12} className="animate-spin" />
          {busy === "uploading" ? "Đang tải ảnh lên…" : "AI đang đọc ảnh và viết nội dung…"}
        </p>
      )}

      {(description || lastImage) && (
        <div className="mt-3">
          <label className="text-[0.6875rem] font-bold uppercase tracking-wide text-muted">
            Yêu cầu chỉnh sửa
          </label>
          <div className="mt-1 flex flex-col gap-2 sm:flex-row">
            <input
              value={request}
              onChange={(event) => setRequest(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void refine();
                }
              }}
              maxLength={400}
              placeholder="Ví dụ: ngắn hơn, giọng thân thiện hơn, thêm câu kêu gọi ủng hộ…"
              className="w-full rounded-control border border-line bg-surface px-3 py-2 text-sm text-ink"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void refine()}
                disabled={Boolean(busy)}
                className="inline-flex items-center gap-1.5 rounded-control bg-pgreen px-3 py-2 text-sm font-bold text-white hover:brightness-95 disabled:opacity-60"
              >
                {busy === "refining" ? <Loader2 size={14} className="animate-spin" /> : <Wand2 size={14} />}
                {busy === "refining" ? "Đang sửa…" : "Sửa"}
              </button>
              {lastImage && (
                <button
                  type="button"
                  onClick={() => void readImage(lastImage)}
                  disabled={Boolean(busy)}
                  className="inline-flex items-center gap-1.5 rounded-control border border-line bg-surface px-3 py-2 text-sm font-bold text-pgreen hover:bg-pgreen/10 disabled:opacity-60"
                  title="Đọc lại ảnh vừa tải và viết bản khác"
                >
                  <Sparkles size={14} /> Viết lại
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {error && <p className="mt-2 text-xs font-semibold text-rose-600">{error}</p>}
    </div>
  );
}
