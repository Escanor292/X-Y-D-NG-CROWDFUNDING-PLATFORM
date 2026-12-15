"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, MapPin, XCircle } from "lucide-react";

const FEATURES = [
  {
    title: "Gợi ý địa chỉ khi nhập",
    api: "Place/AutoComplete",
    needs: "apiKey" as const,
    where:
      "Ủng hộ chiến dịch, mua quà tặng, đặt hàng sản phẩm, sổ địa chỉ, KYC cá nhân và tổ chức, nâng cấp hội viên.",
  },
  {
    title: "Chi tiết địa chỉ đã chọn",
    api: "Place/Detail",
    needs: "apiKey" as const,
    where:
      "Tách tỉnh/thành, phường/xã và lấy toạ độ sau khi người dùng bấm vào một gợi ý, để biểu mẫu địa chỉ điền đúng ô.",
  },
  {
    title: "Chuyển địa chỉ thành toạ độ",
    api: "Geocode",
    needs: "apiKey" as const,
    where:
      "Trang chi tiết đơn hàng đổi địa chỉ giao thành toạ độ để đặt điểm đến trên bản đồ theo dõi kiện hàng. Kết quả được nhớ 7 ngày.",
  },
  {
    title: "Chỉ đường theo đường bộ",
    api: "Direction",
    needs: "apiKey" as const,
    where:
      "Khối theo dõi vận chuyển lấy polyline thật từ Goong để vẽ tuyến đường thay cho đường nối thẳng giữa các mốc. Kết quả được nhớ 1 giờ.",
  },
  {
    title: "Bản đồ theo dõi kiện hàng",
    api: "Maptiles",
    needs: "maptilesKey" as const,
    where:
      "Nền bản đồ của khối theo dõi vận chuyển. Goong chỉ phát hành style vector nên trang dùng OpenStreetMap cho ảnh nền, còn Goong lo geocode và chỉ đường.",
  },
  {
    title: "Cấu hình khoá cho trình duyệt",
    api: "/api/maps/config",
    needs: "none" as const,
    where:
      "Chỉ trả về khoá maptiles và cờ báo đã có khoá geocoding. Khoá geocoding không bao giờ xuống trình duyệt.",
  },
];
import { toast } from "sonner";

type Step = {
  key: string;
  label: string;
  ok: boolean;
  skipped?: boolean;
  status?: number | null;
  ms: number;
  message: string;
  sample?: string;
};

type Report = {
  ok: boolean;
  summary: string;
  checkedAt?: string;
  steps: Step[];
};

export default function GoongDiagnostics({
  apiKey,
  maptilesKey,
}: {
  apiKey?: string;
  maptilesKey?: string;
}) {
  const [address, setAddress] = useState("Đại học Lạc Hồng, Biên Hòa, Đồng Nai");
  const [input, setInput] = useState("Lạc Hồng");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<Report | null>(null);

  const run = async () => {
    setLoading(true);
    setReport(null);
    try {
      const response = await fetch("/api/admin/integrations/goong-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: apiKey || undefined, maptilesKey: maptilesKey || undefined, address, input }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Không kiểm tra được Goong API.");
      setReport(data as Report);
      if (data.ok) toast.success("Goong API hoạt động bình thường.");
      else toast.error(String(data.summary || "Có API Goong đang lỗi."));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không kiểm tra được Goong API.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-5 rounded-3xl border border-emerald-100 bg-emerald-50/40 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-black text-emerald-900">
            <MapPin size={15} /> Kiểm tra Goong API
          </div>
          <p className="mt-1 text-xs text-emerald-800/80">
            Gọi thật các API nền tảng đang dùng: geocoding, autocomplete, place detail, directions và maptiles.
          </p>
        </div>
        <button
          type="button"
          onClick={run}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
        >
          {loading ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
          {loading ? "Đang kiểm tra..." : "Chạy kiểm tra"}
        </button>
      </div>

      <div className="mt-4 rounded-2xl border border-emerald-100 bg-white/80 p-3">
        <p className="text-[0.6875rem] font-black uppercase tracking-wider text-emerald-900">
          Các chỗ trong hệ thống đang dùng Goong
        </p>
        <ul className="mt-2 space-y-2">
          {FEATURES.map((feature) => {
            const ready =
              feature.needs === "none" ||
              (feature.needs === "apiKey" ? Boolean(apiKey?.trim()) : Boolean(maptilesKey?.trim()));
            return (
              <li key={feature.title} className="rounded-xl border border-slate-100 px-3 py-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-800">{feature.title}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[0.625rem] font-black uppercase tracking-wider ${
                      feature.needs === "none"
                        ? "bg-slate-100 text-slate-600"
                        : ready
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {feature.needs === "none" ? "Không cần khoá riêng" : ready ? "Đã có khoá" : "Thiếu khoá"}
                  </span>
                </div>
                <p className="mt-1 text-slate-600">
                  <span className="font-mono text-[0.625rem] text-slate-400">{feature.api}</span> — {feature.where}
                </p>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="text-[0.6875rem] font-bold text-emerald-900">
          Địa chỉ để thử geocode
          <input
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-emerald-200 bg-white px-3 text-sm font-medium text-slate-800"
          />
        </label>
        <label className="text-[0.6875rem] font-bold text-emerald-900">
          Từ khoá để thử autocomplete
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-emerald-200 bg-white px-3 text-sm font-medium text-slate-800"
          />
        </label>
      </div>

      {report && (
        <div className="mt-4 space-y-2">
          <p className={`text-xs font-black ${report.ok ? "text-emerald-800" : "text-amber-800"}`}>{report.summary}</p>
          <ul className="space-y-2">
            {report.steps.map((step) => (
              <li
                key={step.key}
                className="rounded-2xl border border-white bg-white/90 px-3 py-2.5 text-xs shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-bold text-slate-800">
                    {step.ok ? (
                      <CheckCircle2 size={14} className="text-emerald-600" />
                    ) : step.skipped ? (
                      <AlertTriangle size={14} className="text-amber-500" />
                    ) : (
                      <XCircle size={14} className="text-red-500" />
                    )}
                    {step.label}
                  </span>
                  <span className="flex items-center gap-2 text-[0.6875rem] font-semibold text-slate-400">
                    {step.status ? <span>HTTP {step.status}</span> : null}
                    <span>{step.ms} ms</span>
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{step.message}</p>
                {step.sample ? <p className="mt-1 font-mono text-[0.6875rem] text-slate-500">{step.sample}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
