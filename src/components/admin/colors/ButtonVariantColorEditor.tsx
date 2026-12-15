"use client";

import { useState } from "react";
import {
  clearButtonPaletteOverrides,
  getContrastRatio,
  hexToRgb,
  pickReadableForeground,
  resolveThemePalette,
  toRgbaTint,
  type ButtonMode,
  type ThemePalette,
} from "@/lib/color-shared";
import {
  Sun,
  Moon,
  Sparkles,
  RotateCcw,
  Wand2,
  Paintbrush,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
} from "lucide-react";

export type ButtonEditorSection =
  | "gradient"
  | "solid"
  | "primary"
  | "secondary"
  | "outline"
  | "badges"
  | "input";

interface ButtonVariantColorEditorProps {
  lightPalette: ThemePalette;
  darkPalette: ThemePalette;
  buttonMode: ButtonMode;
  themeMode: "light" | "dark";
  activeSection?: ButtonEditorSection | null;
  onChangeThemeMode: (mode: "light" | "dark") => void;
  onChangeLight: (palette: ThemePalette) => void;
  onChangeDark: (palette: ThemePalette) => void;
}

function toPickerHex(color: string, fallback = "#2563eb"): string {
  const rgb = hexToRgb(color);
  if (!rgb) return fallback;
  const hex = (n: number) => n.toString(16).padStart(2, "0");
  return `#${hex(rgb.r)}${hex(rgb.g)}${hex(rgb.b)}`;
}

function ColorInputRow({
  label,
  value,
  onChange,
  allowTransparent = false,
  quickAction,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  allowTransparent?: boolean;
  quickAction?: { label: string; onClick: () => void };
}) {
  const pickerHex = toPickerHex(value, "#e2e8f0");

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.6875rem] font-semibold text-gray-700 dark:text-gray-300">
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          {allowTransparent && (
            <button
              type="button"
              onClick={() => onChange("transparent")}
              className="rounded-md border border-gray-200 px-1.5 py-0.5 text-[0.625rem] font-semibold text-gray-600 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              Trong suốt
            </button>
          )}
          {quickAction && (
            <button
              type="button"
              onClick={quickAction.onClick}
              className="rounded-md border border-primary/30 bg-primary/5 px-1.5 py-0.5 text-[0.625rem] font-semibold text-primary transition hover:bg-primary/10"
            >
              {quickAction.label}
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div
          className="relative h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-black/15 shadow-inner"
          style={{
            backgroundImage:
              "linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)",
            backgroundSize: "8px 8px",
            backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0px",
          }}
        >
          <input
            type="color"
            value={pickerHex}
            onChange={(e) => onChange(e.target.value)}
            className="absolute -inset-2 h-12 w-12 cursor-pointer opacity-0"
            title={`Chọn ${label}`}
          />
          <div className="h-full w-full" style={{ backgroundColor: value }} />
        </div>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#HEX hoặc rgba()"
          className="h-8 min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-2.5 font-mono text-[0.6875rem] text-gray-900 outline-none transition focus:border-primary focus:ring-1 focus:ring-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
        />
      </div>
    </div>
  );
}

function ContrastPill({
  fg,
  bg,
  onAutoFix,
}: {
  fg: string;
  bg: string;
  onAutoFix?: () => void;
}) {
  const ratio = getContrastRatio(fg, bg);
  if (ratio === null) return null;
  const ok = ratio >= 4.5;

  return (
    <div className="flex items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.625rem] font-bold ${
          ok
            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
            : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
        }`}
        title="Tỷ lệ tương phản WCAG giữa chữ và nền (khuyến nghị >= 4.5:1)"
      >
        {ok ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
        {ratio.toFixed(1)}:1
      </span>
      {!ok && onAutoFix && (
        <button
          type="button"
          onClick={onAutoFix}
          className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[0.625rem] font-bold text-amber-800 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
          title="Tự động chọn màu chữ đen hoặc trắng dễ đọc nhất"
        >
          <Wand2 className="h-2.5 w-2.5" />
          Tối ưu chữ
        </button>
      )}
    </div>
  );
}

export function ButtonVariantColorEditor({
  lightPalette,
  darkPalette,
  buttonMode,
  themeMode,
  activeSection,
  onChangeThemeMode,
  onChangeLight,
  onChangeDark,
}: ButtonVariantColorEditorProps) {
  const [hoverPreview, setHoverPreview] = useState<string | null>(null);
  const current = themeMode === "light" ? lightPalette : darkPalette;
  const resolved = resolveThemePalette(current);
  const isSolidMode = buttonMode === "solid";

  const updateKey = (patch: Partial<ThemePalette>) => {
    if (themeMode === "light") {
      onChangeLight({ ...lightPalette, ...patch });
    } else {
      onChangeDark({ ...darkPalette, ...patch });
    }
  };

  const resetAllOverrides = () => {
    if (themeMode === "light") {
      onChangeLight(clearButtonPaletteOverrides(lightPalette));
    } else {
      onChangeDark(clearButtonPaletteOverrides(darkPalette));
    }
  };

  const cardHighlight = (section: ButtonEditorSection) =>
    activeSection === section
      ? "border-primary ring-2 ring-primary/20 bg-primary/[0.02]"
      : "border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900";

  return (
    <div id="button-variant-color-editor" className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-4 dark:border-gray-800">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Paintbrush className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
              Tùy chỉnh màu chi tiết từng Nút bấm, Nhãn & Ô nhập toàn trang
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Chỉnh riêng màu nền, hover, viền và chữ cho 5 biến thể nút, 3 nhóm nhãn và ô nhập liệu — đồng bộ xuyên suốt toàn bộ website.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetAllOverrides}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
            title="Xóa tùy biến riêng của nút/nhãn để tự động theo bảng màu gốc"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Theo bảng màu gốc
          </button>

          <div className="inline-flex rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
            <button
              type="button"
              onClick={() => onChangeThemeMode("light")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                themeMode === "light"
                  ? "bg-white text-amber-600 shadow-sm dark:bg-gray-700 dark:text-amber-400"
                  : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Light
            </button>
            <button
              type="button"
              onClick={() => onChangeThemeMode("dark")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                themeMode === "dark"
                  ? "bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-400"
                  : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Dark
            </button>
          </div>
        </div>
      </div>

      {/* 5 Button Variants Grid */}
      <div>
        <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
          <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
          5 Biến thể Nút bấm
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {/* 1. Nút chuyển sắc (Gradient) */}
          <div id="btn-editor-gradient" className={`flex flex-col gap-3 rounded-2xl border p-4 transition ${cardHighlight("gradient")}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  1. Nút chuyển sắc
                </h4>
                <p className="text-[0.6875rem] text-gray-500">
                  Dùng cho CTA chính trên Navbar, Hero, Gây quỹ, Mua ngay
                </p>
              </div>
              <ContrastPill
                fg={resolved.gradientForeground}
                bg={resolved.gradientFrom}
                onAutoFix={() =>
                  updateKey({
                    gradientForeground: pickReadableForeground(resolved.gradientFrom),
                  })
                }
              />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3 dark:bg-gray-950/60">
              <button
                type="button"
                className="rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition"
                style={{
                  background: isSolidMode
                    ? resolved.flat
                    : `linear-gradient(135deg, ${resolved.gradientFrom} 0%, ${resolved.gradientTo} 100%)`,
                  color: isSolidMode ? resolved.flatForeground : resolved.gradientForeground,
                }}
              >
                Nút chuyển sắc
              </button>
              <button
                type="button"
                onClick={() =>
                  updateKey({
                    gradientFrom: undefined,
                    gradientTo: undefined,
                    gradientForeground: undefined,
                  })
                }
                className="text-[0.6875rem] font-semibold text-primary hover:underline"
              >
                Theo pgreen → fgreen
              </button>
            </div>

            {isSolidMode && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 text-[0.6875rem] text-blue-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
                Đang bật <strong>Chế độ Nút 1 màu</strong> — nút chuyển sắc toàn sàn hiện đang đồng bộ theo màu <em>Nút đặc</em>.
              </div>
            )}

            <div className="space-y-2.5">
              <ColorInputRow
                label="Màu bắt đầu (Gradient Start)"
                value={resolved.gradientFrom}
                onChange={(v) => updateKey({ gradientFrom: v })}
              />
              <ColorInputRow
                label="Màu kết thúc (Gradient End)"
                value={resolved.gradientTo}
                onChange={(v) => updateKey({ gradientTo: v })}
              />
              <ColorInputRow
                label="Màu chữ trên nút"
                value={resolved.gradientForeground}
                onChange={(v) => updateKey({ gradientForeground: v })}
                quickAction={{
                  label: "Tự cân bằng",
                  onClick: () =>
                    updateKey({
                      gradientForeground: pickReadableForeground(resolved.gradientFrom),
                    }),
                }}
              />
            </div>
          </div>

          {/* 2. Nút đặc (Solid / Flat) */}
          <div id="btn-editor-solid" className={`flex flex-col gap-3 rounded-2xl border p-4 transition ${cardHighlight("solid")}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  2. Nút đặc (Flat)
                </h4>
                <p className="text-[0.6875rem] text-gray-500">
                  Nút đơn sắc cố định & màu dự phòng khi bật Chế độ 1 màu
                </p>
              </div>
              <ContrastPill
                fg={resolved.flatForeground}
                bg={resolved.flat}
                onAutoFix={() =>
                  updateKey({ flatForeground: pickReadableForeground(resolved.flat) })
                }
              />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3 dark:bg-gray-950/60">
              <button
                type="button"
                onMouseEnter={() => setHoverPreview("solid")}
                onMouseLeave={() => setHoverPreview(null)}
                className="rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition"
                style={{
                  backgroundColor: hoverPreview === "solid" ? resolved.flatHover : resolved.flat,
                  color: resolved.flatForeground,
                }}
              >
                Nút đặc
              </button>
              <span className="text-[0.625rem] text-gray-400">Rê chuột để thử Hover</span>
            </div>

            <div className="space-y-2.5">
              <ColorInputRow
                label="Màu nền nút"
                value={resolved.flat}
                onChange={(v) => updateKey({ flat: v })}
              />
              <ColorInputRow
                label="Màu khi rê chuột (Hover)"
                value={resolved.flatHover}
                onChange={(v) => updateKey({ flatHover: v })}
              />
              <ColorInputRow
                label="Màu chữ trên nút"
                value={resolved.flatForeground}
                onChange={(v) => updateKey({ flatForeground: v })}
                quickAction={{
                  label: "Tự cân bằng",
                  onClick: () =>
                    updateKey({ flatForeground: pickReadableForeground(resolved.flat) }),
                }}
              />
            </div>
          </div>

          {/* 3. Nút chính (Primary & Chọn) */}
          <div id="btn-editor-primary" className={`flex flex-col gap-3 rounded-2xl border p-4 transition ${cardHighlight("primary")}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  3. Nút chính & nút Chọn
                </h4>
                <p className="text-[0.6875rem] text-gray-500">
                  Dùng cho nút hành động chính, Lưu, Chọn, Xác nhận
                </p>
              </div>
              <ContrastPill
                fg={resolved.primaryForeground}
                bg={resolved.primary}
                onAutoFix={() =>
                  updateKey({
                    primaryForeground: pickReadableForeground(resolved.primary),
                  })
                }
              />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3 dark:bg-gray-950/60">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onMouseEnter={() => setHoverPreview("primary")}
                  onMouseLeave={() => setHoverPreview(null)}
                  className="rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition"
                  style={{
                    backgroundColor:
                      hoverPreview === "primary" ? resolved.primaryHover : resolved.primary,
                    color: resolved.primaryForeground,
                  }}
                >
                  Nút chính
                </button>
                <button
                  type="button"
                  className="rounded-xl px-3 py-1.5 text-xs font-bold shadow-sm"
                  style={{
                    backgroundColor: resolved.primary,
                    color: resolved.primaryForeground,
                  }}
                >
                  Chọn
                </button>
              </div>
              <span className="text-[0.625rem] text-gray-400">Hover để thử</span>
            </div>

            <div className="space-y-2.5">
              <ColorInputRow
                label="Màu nền chính (Primary)"
                value={resolved.primary}
                onChange={(v) => updateKey({ primary: v })}
              />
              <ColorInputRow
                label="Màu khi rê chuột (Hover)"
                value={resolved.primaryHover}
                onChange={(v) => updateKey({ primaryHover: v })}
              />
              <ColorInputRow
                label="Màu chữ trên nút chính"
                value={resolved.primaryForeground}
                onChange={(v) => updateKey({ primaryForeground: v })}
                quickAction={{
                  label: "Tự cân bằng",
                  onClick: () =>
                    updateKey({
                      primaryForeground: pickReadableForeground(resolved.primary),
                    }),
                }}
              />
            </div>
          </div>

          {/* 4. Nút phụ (Secondary) */}
          <div id="btn-editor-secondary" className={`flex flex-col gap-3 rounded-2xl border p-4 transition ${cardHighlight("secondary")}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  4. Nút phụ (Secondary)
                </h4>
                <p className="text-[0.6875rem] text-gray-500">
                  Dùng cho hành động phụ, tag nhấn mạnh & thanh tiến độ phụ
                </p>
              </div>
              <ContrastPill
                fg={resolved.secondaryForeground}
                bg={resolved.secondary}
                onAutoFix={() =>
                  updateKey({
                    secondaryForeground: pickReadableForeground(resolved.secondary),
                  })
                }
              />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3 dark:bg-gray-950/60">
              <button
                type="button"
                onMouseEnter={() => setHoverPreview("secondary")}
                onMouseLeave={() => setHoverPreview(null)}
                className="rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition"
                style={{
                  backgroundColor:
                    hoverPreview === "secondary"
                      ? resolved.secondaryHover
                      : resolved.secondary,
                  color: resolved.secondaryForeground,
                }}
              >
                Phụ
              </button>
              <span className="text-[0.625rem] text-gray-400">Hỗ trợ chữ tối/sáng riêng</span>
            </div>

            <div className="space-y-2.5">
              <ColorInputRow
                label="Màu nền phụ (Secondary)"
                value={resolved.secondary}
                onChange={(v) => updateKey({ secondary: v })}
              />
              <ColorInputRow
                label="Màu khi rê chuột (Hover)"
                value={resolved.secondaryHover}
                onChange={(v) => updateKey({ secondaryHover: v })}
              />
              <ColorInputRow
                label="Màu chữ nút phụ"
                value={resolved.secondaryForeground}
                onChange={(v) => updateKey({ secondaryForeground: v })}
                quickAction={{
                  label: "Tự cân bằng",
                  onClick: () =>
                    updateKey({
                      secondaryForeground: pickReadableForeground(resolved.secondary),
                    }),
                }}
              />
            </div>
          </div>

          {/* 5. Nút viền (Outline) */}
          <div id="btn-editor-outline" className={`flex flex-col gap-3 rounded-2xl border p-4 transition md:col-span-2 xl:col-span-2 ${cardHighlight("outline")}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  5. Nút viền (Outline)
                </h4>
                <p className="text-[0.6875rem] text-gray-500">
                  Dùng cho nút Khám phá, Hủy, Chia sẻ, Đóng hộp thoại & nút phụ có viền
                </p>
              </div>
              <ContrastPill
                fg={resolved.outlineText}
                bg={
                  resolved.outlineBg === "transparent"
                    ? resolved.surface
                    : resolved.outlineBg
                }
                onAutoFix={() =>
                  updateKey({
                    outlineText: pickReadableForeground(
                      resolved.outlineBg === "transparent"
                        ? resolved.surface
                        : resolved.outlineBg
                    ),
                  })
                }
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-950/60">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onMouseEnter={() => setHoverPreview("outline")}
                  onMouseLeave={() => setHoverPreview(null)}
                  className="rounded-xl border px-4 py-2 text-xs font-semibold transition"
                  style={{
                    backgroundColor:
                      hoverPreview === "outline" ? resolved.outlineHoverBg : resolved.outlineBg,
                    borderColor: resolved.outlineBorder,
                    color: resolved.outlineText,
                  }}
                >
                  Viền
                </button>
                <span className="text-[0.6875rem] text-gray-500">
                  (Rê chuột để xem màu nền Hover)
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateKey({
                    outlineBg: undefined,
                    outlineBorder: undefined,
                    outlineText: undefined,
                    outlineHoverBg: undefined,
                  })
                }
                className="text-[0.6875rem] font-semibold text-primary hover:underline"
              >
                Theo nền & viền bảng màu
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ColorInputRow
                label="Màu nền nút viền"
                value={resolved.outlineBg}
                onChange={(v) => updateKey({ outlineBg: v })}
                allowTransparent
              />
              <ColorInputRow
                label="Màu viền (Border)"
                value={resolved.outlineBorder}
                onChange={(v) => updateKey({ outlineBorder: v })}
              />
              <ColorInputRow
                label="Màu chữ nút viền"
                value={resolved.outlineText}
                onChange={(v) => updateKey({ outlineText: v })}
              />
              <ColorInputRow
                label="Màu nền khi rê chuột (Hover)"
                value={resolved.outlineHoverBg}
                onChange={(v) => updateKey({ outlineHoverBg: v })}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3 Badge Variants + Sample Input */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Badges */}
        <div
          id="btn-editor-badges"
          className={`space-y-4 rounded-2xl border p-4 transition lg:col-span-7 ${cardHighlight("badges")}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="flex items-center gap-1.5 text-sm font-bold text-gray-900 dark:text-white">
                <Sparkles className="h-4 w-4 text-primary" />
                3 Nhóm Nhãn / Huy hiệu (Badges)
              </h4>
              <p className="text-[0.6875rem] text-gray-500">
                Đồng bộ nhãn trạng thái, nhãn nổi bật và nhãn danh mục trên thẻ chiến dịch, sản phẩm & bảng quản trị
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* Badge 1: Info */}
            <div className="space-y-2.5 rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-950/50">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.6875rem] font-bold"
                style={{ backgroundColor: resolved.badgeInfoBg, color: resolved.badgeInfoText }}
              >
                <CheckCircle2 className="h-3 w-3" />
                Đang thực hiện
              </span>
              <ColorInputRow
                label="Màu chữ nhãn"
                value={resolved.badgeInfoText}
                onChange={(v) => updateKey({ badgeInfoText: v })}
              />
              <ColorInputRow
                label="Màu nền nhãn"
                value={resolved.badgeInfoBg}
                onChange={(v) => updateKey({ badgeInfoBg: v })}
                quickAction={{
                  label: "Nền mờ 12%",
                  onClick: () =>
                    updateKey({ badgeInfoBg: toRgbaTint(resolved.badgeInfoText, 0.12) }),
                }}
              />
            </div>

            {/* Badge 2: Accent */}
            <div className="space-y-2.5 rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-950/50">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.6875rem] font-bold"
                style={{ backgroundColor: resolved.badgeAccentBg, color: resolved.badgeAccentText }}
              >
                ★ Nổi bật tuần này
              </span>
              <ColorInputRow
                label="Màu chữ nhãn"
                value={resolved.badgeAccentText}
                onChange={(v) => updateKey({ badgeAccentText: v })}
              />
              <ColorInputRow
                label="Màu nền nhãn"
                value={resolved.badgeAccentBg}
                onChange={(v) => updateKey({ badgeAccentBg: v })}
                quickAction={{
                  label: "Nền mờ 14%",
                  onClick: () =>
                    updateKey({ badgeAccentBg: toRgbaTint(resolved.badgeAccentText, 0.14) }),
                }}
              />
            </div>

            {/* Badge 3: Brand */}
            <div className="space-y-2.5 rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-gray-950/50">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.6875rem] font-bold"
                style={{ backgroundColor: resolved.badgeBrandBg, color: resolved.badgeBrandText }}
              >
                🌱 Sinh thái
              </span>
              <ColorInputRow
                label="Màu chữ nhãn"
                value={resolved.badgeBrandText}
                onChange={(v) => updateKey({ badgeBrandText: v })}
              />
              <ColorInputRow
                label="Màu nền nhãn"
                value={resolved.badgeBrandBg}
                onChange={(v) => updateKey({ badgeBrandBg: v })}
                quickAction={{
                  label: "Nền mờ 14%",
                  onClick: () =>
                    updateKey({ badgeBrandBg: toRgbaTint(resolved.badgeBrandText, 0.14) }),
                }}
              />
            </div>
          </div>
        </div>

        {/* Input */}
        <div
          id="btn-editor-input"
          className={`space-y-4 rounded-2xl border p-4 transition lg:col-span-5 ${cardHighlight("input")}`}
        >
          <div>
            <h4 className="text-sm font-bold text-gray-900 dark:text-white">
              Ô nhập liệu (Input & Ô số tiền)
            </h4>
            <p className="text-[0.6875rem] text-gray-500">
              Áp dụng cho ô số tiền ủng hộ, ô tìm kiếm & biểu mẫu Input hệ thống
            </p>
          </div>

          <div className="flex gap-2 rounded-xl bg-gray-50 p-3 dark:bg-gray-950/60">
            <input
              type="text"
              readOnly
              value="100,000 VND"
              className="w-full rounded-xl border px-3 py-1.5 text-xs font-bold outline-none"
              style={{
                backgroundColor: resolved.inputBg,
                borderColor: resolved.inputBorder,
                color: resolved.inputText,
              }}
            />
            <button
              type="button"
              className="shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold"
              style={{
                backgroundColor: resolved.primary,
                color: resolved.primaryForeground,
              }}
            >
              Chọn
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <ColorInputRow
              label="Nền ô nhập"
              value={resolved.inputBg}
              onChange={(v) => updateKey({ inputBg: v })}
            />
            <ColorInputRow
              label="Viền ô nhập"
              value={resolved.inputBorder}
              onChange={(v) => updateKey({ inputBorder: v })}
            />
            <ColorInputRow
              label="Chữ ô nhập"
              value={resolved.inputText}
              onChange={(v) => updateKey({ inputText: v })}
            />
            <ColorInputRow
              label="Viền Focus"
              value={resolved.inputFocusRing}
              onChange={(v) => updateKey({ inputFocusRing: v })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
