"use client";

import { useState } from "react";
import {
  resolveThemePalette,
  type ButtonMode,
  type ThemePalette,
} from "@/lib/color-shared";
import {
  GRADIENT_BUTTONS_INVENTORY,
  SOLID_BUTTONS_INVENTORY,
  OUTLINE_BUTTONS_INVENTORY,
  getButtonInventoryStats,
  type ButtonInventoryItem,
} from "@/lib/button-inventory";
import {
  Sparkles,
  Layers,
  CheckCircle2,
  ListFilter,
  Eye,
  Info,
  ChevronDown,
  ChevronUp,
  Palette,
} from "lucide-react";

interface ButtonModeManagerProps {
  buttonMode: ButtonMode;
  lightPalette: ThemePalette;
  onChangeMode: (mode: ButtonMode) => void;
}

export function ButtonModeManager({
  buttonMode,
  lightPalette,
  onChangeMode,
}: ButtonModeManagerProps) {
  const [showDetails, setShowDetails] = useState(false);
  const [activeTab, setActiveTab] = useState<"gradient" | "solid" | "outline">("gradient");

  const stats = getButtonInventoryStats(buttonMode);
  const isSolid = buttonMode === "solid";

  const resolvedLight = resolveThemePalette(lightPalette);
  const pgreen = resolvedLight.gradientFrom;
  const fgreen = resolvedLight.gradientTo;
  const flatColor = resolvedLight.flat;

  const demoGradientStyle = {
    background: `linear-gradient(135deg, ${pgreen} 0%, ${fgreen} 100%)`,
    color: resolvedLight.gradientForeground,
  };

  const demoSolidStyle = {
    backgroundColor: flatColor,
    color: resolvedLight.flatForeground,
  };

  const activeDemoStyle = isSolid ? demoSolidStyle : demoGradientStyle;

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4 dark:border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <Palette className="h-4 w-4" />
            </span>
            <h3 className="text-lg font-black text-gray-900 dark:text-white">
              Chế độ Nút bấm toàn hệ thống & Kiểm kê
            </h3>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Chuyển đổi linh hoạt giữa nút chuyển sắc (gradient) và nút 1 màu (solid). Toàn bộ các nút trên nền tảng sẽ đồng bộ theo.
          </p>
        </div>

        {/* Live Status Badge */}
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
            isSolid
              ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
          }`}
        >
          <span className="h-2 w-2 rounded-full animate-pulse bg-current" />
          {isSolid ? "Đang áp dụng: Nút 1 màu (Solid)" : "Đang áp dụng: Nút chuyển sắc (Gradient)"}
        </span>
      </div>

      {/* 2 Chế độ lựa chọn chính (Interactive Selector Cards) */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Lựa chọn 1: Nút chuyển sắc */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onChangeMode("gradient")}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onChangeMode("gradient"); }}
          className={`relative cursor-pointer rounded-3xl border p-5 transition-all duration-300 ${
            !isSolid
              ? "border-emerald-500 bg-emerald-50/40 shadow-md ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:bg-emerald-950/20"
              : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-400 text-white shadow-sm">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white">
                  Chế độ Nút chuyển sắc (Gradient)
                </h4>
                <p className="text-[0.6875rem] text-gray-500 dark:text-gray-400">
                  Hiệu ứng dải màu chuyển động sinh động, bắt mắt
                </p>
              </div>
            </div>
            {!isSolid && (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            )}
          </div>

          {/* Mẫu nút demo trực tiếp */}
          <div className="mt-4 flex items-center justify-between rounded-2xl border border-gray-100 bg-white p-3 dark:border-gray-800 dark:bg-gray-950">
            <span className="text-xs text-gray-500">Mẫu hiển thị:</span>
            <div
              className="rounded-full px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:shadow-md cursor-default"
              style={demoGradientStyle}
            >
              Gây quỹ ngay
            </div>
          </div>

          <p className="mt-3 text-[0.6875rem] text-gray-500 leading-relaxed dark:text-gray-400">
            • Áp dụng dải màu mượt từ <span className="font-mono font-bold text-gray-700 dark:text-gray-300">{pgreen}</span> sang <span className="font-mono font-bold text-gray-700 dark:text-gray-300">{fgreen}</span>.<br />
            • Phù hợp với phong cách hiện đại, tạo điểm nhấn hành động mạnh mẽ.
          </p>
        </div>

        {/* Lựa chọn 2: Nút 1 màu */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onChangeMode("solid")}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onChangeMode("solid"); }}
          className={`relative cursor-pointer rounded-3xl border p-5 transition-all duration-300 ${
            isSolid
              ? "border-blue-500 bg-blue-50/40 shadow-md ring-2 ring-blue-500/20 dark:border-blue-500 dark:bg-blue-950/20"
              : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
                <Layers className="h-4 w-4" />
              </span>
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white">
                  Chế độ Nút 1 màu (Solid 1-Color)
                </h4>
                <p className="text-[0.6875rem] text-gray-500 dark:text-gray-400">
                  Màu phẳng nguyên bản, tối giản, đồng nhất
                </p>
              </div>
            </div>
            {isSolid && (
              <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0" />
            )}
          </div>

          {/* Mẫu nút demo trực tiếp */}
          <div className="mt-4 flex items-center justify-between rounded-2xl border border-gray-100 bg-white p-3 dark:border-gray-800 dark:bg-gray-950">
            <span className="text-xs text-gray-500">Mẫu hiển thị:</span>
            <div
              className="rounded-full px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:shadow-md cursor-default"
              style={demoSolidStyle}
            >
              Gây quỹ ngay
            </div>
          </div>

          <p className="mt-3 text-[0.6875rem] text-gray-500 leading-relaxed dark:text-gray-400">
            • Áp dụng 1 màu đồng nhất phẳng <span className="font-mono font-bold text-gray-700 dark:text-gray-300">{flatColor}</span> (không dải gradient).<br />
            • Toàn bộ 24 nút chuyển sắc trên hệ thống sẽ <strong>tự động đồng bộ sang 1 màu</strong>.
          </p>
        </div>
      </div>

      {/* Hộp xem trước trực quan tương tác (Live Preview Box) */}
      <div className="rounded-3xl border border-gray-200 bg-slate-50/70 p-5 dark:border-gray-800 dark:bg-gray-900/50">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            <span className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-200">
              Mô phỏng nút trên Navbar hệ thống:
            </span>
          </div>

          {/* Render chính xác nút Gây quỹ ngay như hình user gửi */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-full px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-300 hover:scale-105 active:scale-95"
              style={activeDemoStyle}
            >
              Gây quỹ ngay
            </button>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              ({isSolid ? "Đang là Nút 1 màu" : "Đang là Nút chuyển sắc"})
            </span>
          </div>
        </div>
      </div>

      {/* Khung thống kê phân loại & kiểm kê số lượng nút (Inventory Counters) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ListFilter className="h-4 w-4 text-gray-500" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Kiểm kê phân loại Nút bấm toàn nền tảng
            </h4>
          </div>
          <button
            type="button"
            onClick={() => setShowDetails(!showDetails)}
            className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
          >
            {showDetails ? (
              <>
                Thu gọn danh sách <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Xem chi tiết 78 vị trí nút <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>

        {/* 4 Thẻ chỉ số kiểm kê */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {/* Card 1: Nút chuyển sắc */}
          <div className="rounded-2xl border border-emerald-100 bg-white p-3.5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-gray-400">
              Nút chuyển sắc gốc
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {stats.gradientOriginalCount}
              </span>
              <span className="text-xs text-gray-500">vị trí</span>
            </div>
            <p className="mt-1 text-[0.625rem] text-gray-500">
              {isSolid ? "👉 Đã đồng bộ sang 1 màu" : "Đang hiển thị gradient"}
            </p>
          </div>

          {/* Card 2: Nút 1 màu cố định */}
          <div className="rounded-2xl border border-blue-100 bg-white p-3.5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-gray-400">
              Nút 1 màu cố định
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-blue-600 dark:text-blue-400">
                {stats.solidOriginalCount}
              </span>
              <span className="text-xs text-gray-500">vị trí</span>
            </div>
            <p className="mt-1 text-[0.625rem] text-gray-500">
              Nút chức năng / quản trị
            </p>
          </div>

          {/* Card 3: Nút viền / phụ */}
          <div className="rounded-2xl border border-gray-100 bg-white p-3.5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-gray-400">
              Nút viền / Phụ trợ
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-gray-700 dark:text-gray-200">
                {stats.outlineOriginalCount}
              </span>
              <span className="text-xs text-gray-500">vị trí</span>
            </div>
            <p className="mt-1 text-[0.625rem] text-gray-500">
              Outline, secondary, cancel
            </p>
          </div>

          {/* Card 4: Tổng số nút */}
          <div className="rounded-2xl border border-gray-100 bg-white p-3.5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-gray-400">
              Tổng số nút kiểm soát
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-gray-900 dark:text-white">
                {stats.totalButtonsCount}
              </span>
              <span className="text-xs text-gray-500">vị trí</span>
            </div>
            <p className="mt-1 text-[0.625rem] text-gray-500">
              Kiểm kê 100% toàn sàn
            </p>
          </div>
        </div>

        {/* Thông báo đồng bộ (Sync notification) */}
        <div className="flex items-start gap-2 rounded-2xl bg-slate-50 p-3 text-xs text-gray-600 dark:bg-gray-800/60 dark:text-gray-300">
          <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-gray-800 dark:text-white">Cơ chế đồng bộ tự động: </span>
            {stats.syncNote}
          </div>
        </div>

        {/* Bảng chi tiết từng nút (Detailed Inventory Drawer/Accordion) */}
        {showDetails && (
          <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 space-y-4">
            <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-3 dark:border-gray-800">
              <button
                type="button"
                onClick={() => setActiveTab("gradient")}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  activeTab === "gradient"
                    ? "bg-emerald-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
                }`}
              >
                Nhóm nút Chuyển sắc ({GRADIENT_BUTTONS_INVENTORY.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("solid")}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  activeTab === "solid"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
                }`}
              >
                Nhóm nút 1 màu ({SOLID_BUTTONS_INVENTORY.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("outline")}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  activeTab === "outline"
                    ? "bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
                }`}
              >
                Nhóm nút Viền / Phụ ({OUTLINE_BUTTONS_INVENTORY.length})
              </button>
            </div>

            {/* Danh sách items */}
            <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
              {(activeTab === "gradient"
                ? GRADIENT_BUTTONS_INVENTORY
                : activeTab === "solid"
                ? SOLID_BUTTONS_INVENTORY
                : OUTLINE_BUTTONS_INVENTORY
              ).map((item: ButtonInventoryItem, index) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50/50 p-2.5 text-xs dark:border-gray-800 dark:bg-gray-950/40"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[0.6875rem] text-gray-400 w-5 text-right">
                      #{index + 1}
                    </span>
                    <div>
                      <span className="font-bold text-gray-900 dark:text-white">
                        {item.name}
                      </span>
                      <p className="text-[0.6875rem] text-gray-500 dark:text-gray-400">
                        {item.location}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[0.625rem] text-gray-400 hidden sm:inline">
                      {item.component.split("/").pop()}
                    </span>

                    {/* Trạng thái đồng bộ theo buttonMode */}
                    {activeTab === "gradient" ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[0.625rem] font-bold ${
                          isSolid
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        }`}
                      >
                        {isSolid ? "Đã đồng bộ sang 1 màu" : "Đang chuyển sắc"}
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[0.625rem] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {activeTab === "solid" ? "Nút 1 màu" : "Nút viền"}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

