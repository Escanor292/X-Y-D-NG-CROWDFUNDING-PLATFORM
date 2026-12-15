"use client";

import { useState } from "react";
import { type ColorConfig, resolveThemePalette } from "@/lib/color-shared";
import { useBrandName } from "@/i18n";
import type { ButtonEditorSection } from "./ButtonVariantColorEditor";
import {
    Sun,
    Moon,
    Heart,
    Share2,
    Users,
    Clock,
    Sparkles,
    ShieldCheck,
    CheckCircle2,
    ArrowUpRight,
} from "lucide-react";

interface ColorLivePreviewProps {
    config: ColorConfig;
    themeMode?: "light" | "dark";
    onChangeThemeMode?: (mode: "light" | "dark") => void;
    onSelectElement?: (section: ButtonEditorSection) => void;
}

export function ColorLivePreview({
    config,
    themeMode,
    onChangeThemeMode,
    onSelectElement,
}: ColorLivePreviewProps) {
    const brandName = useBrandName();
    const [internalMode, setInternalMode] = useState<"light" | "dark">("light");
    const [hoveredBtn, setHoveredBtn] = useState<string | null>(null);
    const previewMode = themeMode ?? internalMode;
    const setPreviewMode = onChangeThemeMode ?? setInternalMode;
    const isSolid = config.buttonMode === "solid";

    const rawPalette = previewMode === "light" ? config.light : config.dark;
    const palette = resolveThemePalette(rawPalette);
    const isDark = previewMode === "dark";

    const handlePick = (section: ButtonEditorSection) => {
        onSelectElement?.(section);
    };

    // Build scoped inline style for the preview container
    const previewStyles = {
        backgroundColor: palette.background,
        color: palette.foreground,
        borderColor: palette.border,
    };

    return (
        <div className="space-y-4">
            {/* Header Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    <div>
                        <h3 className="font-bold text-gray-900 dark:text-gray-100">
                            Live interactive preview
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            The UI pieces below update instantly with the palette you are choosing.
                        </p>
                    </div>
                </div>

                {/* Light / Dark Preview Switcher */}
                <div className="inline-flex rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
                    <button
                        type="button"
                        onClick={() => setPreviewMode("light")}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            previewMode === "light"
                                ? "bg-white text-amber-600 shadow-sm dark:bg-gray-700 dark:text-amber-400"
                                : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                        }`}
                    >
                        <Sun className="h-3.5 w-3.5" />
                        Light mode
                    </button>
                    <button
                        type="button"
                        onClick={() => setPreviewMode("dark")}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            previewMode === "dark"
                                ? "bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-400"
                                : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                        }`}
                    >
                        <Moon className="h-3.5 w-3.5" />
                        Dark mode
                    </button>
                </div>
            </div>

            {/* Themed Preview Canvas */}
            <div
                className={`overflow-hidden rounded-3xl border p-6 transition-all duration-300 md:p-8 ${
                    isDark ? "dark" : ""
                }`}
                style={previewStyles}
            >
                {/* Simulated Mini Navbar */}
                <header
                    className="mb-8 flex items-center justify-between rounded-2xl border px-5 py-3 shadow-sm backdrop-blur-md"
                    style={{
                        backgroundColor: palette.surface,
                        borderColor: palette.border,
                    }}
                >
                    <div className="flex items-center gap-3">
                        <div
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-lg font-bold text-white shadow-sm"
                            style={{ backgroundColor: palette.pgreen }}
                        >
                            🌱
                        </div>
                        <div>
                            <span
                                className="font-display font-extrabold tracking-tight"
                                style={{ color: palette.dblue }}
                            >
                                {brandName.toLocaleUpperCase("vi-VN")}
                            </span>
                            <span
                                className="ml-2 hidden rounded-full px-2 py-0.5 text-[0.625rem] font-bold uppercase md:inline-block"
                                style={{
                                    backgroundColor: `${palette.secondary}20`,
                                    color: palette.primary,
                                }}
                            >
                                Preview Mode
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => handlePick("outline")}
                            className="rounded-xl border px-3 py-1.5 text-xs font-semibold transition hover:opacity-80"
                            style={{
                                borderColor: palette.outlineBorder,
                                color: palette.outlineText,
                                backgroundColor: palette.outlineBg,
                            }}
                        >
                            Explore
                        </button>
                        <button
                            type="button"
                            onClick={() => handlePick("gradient")}
                            className="rounded-xl px-4 py-1.5 text-xs font-bold shadow-sm transition hover:opacity-90"
                            style={{
                                background: isSolid
                                    ? palette.flat
                                    : `linear-gradient(135deg, ${palette.gradientFrom}, ${palette.gradientTo})`,
                                color: isSolid ? palette.flatForeground : palette.gradientForeground,
                            }}
                        >
                            Create campaign
                        </button>
                    </div>
                </header>

                {/* Grid Showcase */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Left: Featured Campaign Card (7 cols) */}
                    <div className="lg:col-span-7">
                        <div
                            className="group relative overflow-hidden rounded-3xl border shadow-md transition-all hover:shadow-xl"
                            style={{
                                backgroundColor: palette.surface,
                                borderColor: palette.border,
                            }}
                        >
                            {/* Card Image Banner */}
                            <div className="relative h-52 w-full overflow-hidden bg-gradient-to-tr from-gray-200 to-gray-300 dark:from-gray-800 dark:to-gray-700">
                                <div
                                    className="absolute inset-0 opacity-80"
                                    style={{
                                        background: `linear-gradient(135deg, ${palette.pgreen}40 0%, ${palette.tblue}50 100%)`,
                                    }}
                                />
                                <div className="absolute top-3 left-3 flex items-center gap-2">
                                    <span
                                        className="rounded-full px-3 py-1 text-xs font-bold text-white shadow-md backdrop-blur-md"
                                        style={{ backgroundColor: palette.pgreen }}
                                    >
                                        Green environment
                                    </span>
                                    <span
                                        className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md"
                                    >
                                        <Clock className="h-3 w-3" />
                                        18 days left
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-gray-700 backdrop-blur-md transition hover:bg-white hover:text-red-500 dark:bg-black/40 dark:text-gray-200"
                                >
                                    <Heart className="h-4 w-4" />
                                </button>
                                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white drop-shadow">
                                    <span className="text-xs font-medium opacity-90">Can Gio District, Ho Chi Minh City</span>
                                    <span className="text-xs font-bold">Goal: 250.000.000₫</span>
                                </div>
                            </div>

                            {/* Card Body */}
                            <div className="p-6">
                                <h4
                                    className="font-display text-xl font-bold leading-snug tracking-tight"
                                    style={{ color: palette.dblue }}
                                >
                                    Plant 10,000 mangrove trees to restore the Can Gio mangrove forest
                                </h4>
                                <p
                                    className="mt-2 text-xs leading-relaxed"
                                    style={{ color: palette.muted }}
                                >
                                    A community project to protect the coastal green lung, reduce saltwater intrusion from high tides, and restore the habitat of rare waterbirds.
                                </p>

                                {/* Progress Bar */}
                                <div className="mt-5 space-y-2">
                                    <div className="flex items-baseline justify-between">
                                        <div>
                                            <span
                                                className="text-lg font-extrabold"
                                                style={{ color: palette.primary }}
                                            >
                                                186.500.000 ₫
                                            </span>
                                            <span
                                                className="ml-1 text-xs"
                                                style={{ color: palette.muted }}
                                            >
                                                raised
                                            </span>
                                        </div>
                                        <span
                                            className="text-xs font-bold"
                                            style={{ color: palette.pgreen }}
                                        >
                                            74.6%
                                        </span>
                                    </div>
                                    <div
                                        className="h-2.5 w-full overflow-hidden rounded-full"
                                        style={{ backgroundColor: `${palette.border}` }}
                                    >
                                        <div
                                            className="h-full rounded-full transition-all duration-500"
                                            style={{
                                                width: "74.6%",
                                                background: `linear-gradient(90deg, ${palette.pgreen} 0%, ${palette.secondary} 100%)`,
                                            }}
                                        />
                                    </div>
                                </div>

                                {/* Supporters Info & Actions */}
                                <div
                                    className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4"
                                    style={{ borderColor: palette.border }}
                                >
                                    <div className="flex items-center gap-2">
                                        <div
                                            className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm"
                                            style={{ backgroundColor: palette.secondary }}
                                        >
                                            <Users className="h-4 w-4" />
                                        </div>
                                        <div className="text-xs">
                                            <div
                                                className="font-bold"
                                                style={{ color: palette.foreground }}
                                            >
                                                428 people
                                            </div>
                                            <div style={{ color: palette.muted }}>
                                                have pledged support
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handlePick("outline")}
                                            className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition hover:opacity-80"
                                            style={{
                                                borderColor: palette.outlineBorder,
                                                color: palette.outlineText,
                                                backgroundColor: palette.outlineBg,
                                            }}
                                        >
                                            <Share2 className="h-3.5 w-3.5" />
                                            Share
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handlePick("primary")}
                                            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-md transition hover:scale-[1.02] active:scale-[0.98]"
                                            style={{
                                                backgroundColor: palette.primary,
                                                color: palette.primaryForeground,
                                            }}
                                        >
                                            Support now
                                            <ArrowUpRight className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right: Interactive UI Components & Badges (5 cols) */}
                    <div className="space-y-4 lg:col-span-5">
                        {/* Box 1: Trust & Verification Card */}
                        <div
                            className="rounded-3xl border p-5 shadow-sm"
                            style={{
                                backgroundColor: palette.surface,
                                borderColor: palette.border,
                            }}
                        >
                            <div className="flex items-center gap-2.5">
                                <div
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                                    style={{ backgroundColor: palette.pgreen }}
                                >
                                    <ShieldCheck className="h-5 w-5" />
                                </div>
                                <div>
                                    <h5
                                        className="text-sm font-bold"
                                        style={{ color: palette.foreground }}
                                    >
                                        100% financial transparency
                                    </h5>
                                    <p
                                        className="text-xs"
                                        style={{ color: palette.muted }}
                                    >
                                        Automatic VietQR bank statements
                                    </p>
                                </div>
                            </div>

                            <div
                                className="mt-4 rounded-xl border p-3 text-xs leading-relaxed"
                                style={{
                                    backgroundColor: `${palette.pgreen}12`,
                                    borderColor: `${palette.pgreen}30`,
                                    color: palette.foreground,
                                }}
                            >
                                <span className="font-bold">✦ eKYC verification:</span> The creator has signed a responsibility pledge and reconciled successfully through a guaranteed payment gateway.
                            </div>
                        </div>

                        {/* Box 2: Buttons & Interactive Elements */}
                        <div
                            className="rounded-3xl border p-5 shadow-sm"
                            style={{
                                backgroundColor: palette.surface,
                                borderColor: palette.border,
                            }}
                        >
                            <div className="mb-3 flex items-center justify-between gap-2">
                                <h5
                                    className="text-xs font-bold uppercase tracking-wider"
                                    style={{ color: palette.muted }}
                                >
                                    Button variants & labels
                                </h5>
                                {onSelectElement && (
                                    <span className="text-[0.625rem] font-medium" style={{ color: palette.muted }}>
                                        Bấm vào từng nút để chỉnh màu ↓
                                    </span>
                                )}
                            </div>

                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() => handlePick("gradient")}
                                    title="Bấm để chỉnh màu Nút chuyển sắc"
                                    className="rounded-xl px-3.5 py-2 text-xs font-bold shadow-sm transition-all hover:brightness-105"
                                    style={{
                                        background: isSolid
                                            ? palette.flat
                                            : `linear-gradient(135deg, ${palette.gradientFrom}, ${palette.gradientTo})`,
                                        color: isSolid ? palette.flatForeground : palette.gradientForeground,
                                    }}
                                >
                                    {isSolid ? "Nút đồng bộ 1 màu" : "Gradient button"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handlePick("solid")}
                                    onMouseEnter={() => setHoveredBtn("solid")}
                                    onMouseLeave={() => setHoveredBtn(null)}
                                    title="Bấm để chỉnh màu Nút đặc"
                                    className="rounded-xl px-3.5 py-2 text-xs font-bold shadow-sm transition-all"
                                    style={{
                                        backgroundColor: hoveredBtn === "solid" ? palette.flatHover : palette.flat,
                                        color: palette.flatForeground,
                                    }}
                                >
                                    Solid button
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handlePick("primary")}
                                    onMouseEnter={() => setHoveredBtn("primary")}
                                    onMouseLeave={() => setHoveredBtn(null)}
                                    title="Bấm để chỉnh màu Nút chính"
                                    className="rounded-xl px-3.5 py-2 text-xs font-bold shadow-sm transition-all"
                                    style={{
                                        backgroundColor: hoveredBtn === "primary" ? palette.primaryHover : palette.primary,
                                        color: palette.primaryForeground,
                                    }}
                                >
                                    Primary Button
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handlePick("secondary")}
                                    onMouseEnter={() => setHoveredBtn("secondary")}
                                    onMouseLeave={() => setHoveredBtn(null)}
                                    title="Bấm để chỉnh màu Nút phụ"
                                    className="rounded-xl px-3.5 py-2 text-xs font-bold shadow-sm transition-all"
                                    style={{
                                        backgroundColor: hoveredBtn === "secondary" ? palette.secondaryHover : palette.secondary,
                                        color: palette.secondaryForeground,
                                    }}
                                >
                                    Secondary
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handlePick("outline")}
                                    onMouseEnter={() => setHoveredBtn("outline")}
                                    onMouseLeave={() => setHoveredBtn(null)}
                                    title="Bấm để chỉnh màu Nút viền"
                                    className="rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all"
                                    style={{
                                        borderColor: palette.outlineBorder,
                                        color: palette.outlineText,
                                        backgroundColor: hoveredBtn === "outline" ? palette.outlineHoverBg : palette.outlineBg,
                                    }}
                                >
                                    Outline
                                </button>
                            </div>

                            {/* Badges */}
                            <div className="mt-4 flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => handlePick("badges")}
                                    title="Bấm để chỉnh màu Nhãn"
                                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.6875rem] font-bold transition hover:opacity-85"
                                    style={{
                                        backgroundColor: palette.badgeInfoBg,
                                        color: palette.badgeInfoText,
                                    }}
                                >
                                    <CheckCircle2 className="h-3 w-3" />
                                    In progress
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handlePick("badges")}
                                    title="Bấm để chỉnh màu Nhãn"
                                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.6875rem] font-bold transition hover:opacity-85"
                                    style={{
                                        backgroundColor: palette.badgeAccentBg,
                                        color: palette.badgeAccentText,
                                    }}
                                >
                                    ★ Featured this week
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handlePick("badges")}
                                    title="Bấm để chỉnh màu Nhãn"
                                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.6875rem] font-bold transition hover:opacity-85"
                                    style={{
                                        backgroundColor: palette.badgeBrandBg,
                                        color: palette.badgeBrandText,
                                    }}
                                >
                                    🌱 Ecology
                                </button>
                            </div>

                            {/* Input Form Preview */}
                            <div className="mt-4">
                                <label
                                    className="block text-xs font-medium"
                                    style={{ color: palette.muted }}
                                >
                                    Sample support-amount field:
                                </label>
                                <div className="mt-1 flex gap-2">
                                    <input
                                        type="text"
                                        readOnly
                                        onClick={() => handlePick("input")}
                                        title="Bấm để chỉnh màu Ô nhập"
                                        value="100,000 VND"
                                        className="w-full cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold outline-none transition"
                                        style={{
                                            backgroundColor: palette.inputBg,
                                            borderColor: palette.inputBorder,
                                            color: palette.inputText,
                                        }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => handlePick("primary")}
                                        title="Bấm để chỉnh màu Nút chính / Chọn"
                                        className="shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold"
                                        style={{
                                            backgroundColor: palette.primary,
                                            color: palette.primaryForeground,
                                        }}
                                    >
                                        Choose
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
