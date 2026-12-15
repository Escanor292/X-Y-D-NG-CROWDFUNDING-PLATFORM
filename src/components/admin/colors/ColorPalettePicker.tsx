"use client";

import { useState } from "react";
import { type ThemePalette } from "@/lib/color-shared";
import { useBrandName } from "@/i18n";
import { Sun, Moon, Palette, Sliders, Info } from "lucide-react";

interface ColorPalettePickerProps {
    lightPalette: ThemePalette;
    darkPalette: ThemePalette;
    onChangeLight: (palette: ThemePalette) => void;
    onChangeDark: (palette: ThemePalette) => void;
}

interface ColorFieldMeta {
    key: keyof ThemePalette;
    label: string;
    description: string;
}

const BRAND_FIELDS: ColorFieldMeta[] = [
    {
        key: "primary",
        label: "Primary color (Primary / CTA)",
        description: "Used for primary buttons, key links, and progress bars.",
    },
    {
        key: "primaryHover",
        label: "Primary color on hover",
        description: "State when hovering the primary button.",
    },
    {
        key: "primaryForeground",
        label: "Text on primary color",
        description: "Text or icon color on the primary button (usually #ffffff).",
    },
    {
        key: "secondary",
        label: "Secondary color (Secondary / Tag)",
        description: "Category badge, secondary button, supporting accent.",
    },
    {
        key: "accent",
        label: "Accent color (Accent / Highlight)",
        description: "Prominent icon, special badge, announcement banner.",
    },
];

const SOLID_FIELDS: ColorFieldMeta[] = [
    {
        key: "flat",
        label: "Versatile solid color",
        description: "A flat color, set separately for solid buttons (btn-flat, bg-flat). No gradient. Green gradient buttons stay pgreen → fgreen.",
    },
];

function getSignatureFields(brandName: string): ColorFieldMeta[] {
    return [
        {
            key: "pgreen",
            label: "Tu Te green (pgreen)",
            description: `${brandName} brand colors (text-pgreen, bg-pgreen).`,
        },
        {
            key: "fgreen",
            label: "Sprout green (fgreen)",
            description: "A fresh green that supports the eco gradient (#6BCB77).",
        },
        {
            key: "tblue",
            label: "Sapphire blue (tblue)",
            description: "Supporting blue for gradients and transparent payments (#2F80ED).",
        },
        {
            key: "dblue",
            label: "Deep navy (dblue)",
            description: "Used for formal font-display headings and prestige badges.",
        },
    ];
}

const STRUCTURE_FIELDS: ColorFieldMeta[] = [
    {
        key: "background",
        label: "Full-page background (Background)",
        description: "Background covering the whole page body (warm cream in Light, black navy in Dark).",
    },
    {
        key: "surface",
        label: "Card and frame background (Surface / Card)",
        description: "Background of campaign cards, modals, the navbar, and dropdowns.",
    },
    {
        key: "surfaceHover",
        label: "Card background on hover",
        description: "Background when hovering article blocks or list items.",
    },
    {
        key: "foreground",
        label: "Primary text (Foreground / Text)",
        description: "Text color for article body and h1-h6 headings.",
    },
    {
        key: "muted",
        label: "Secondary text (Muted Text)",
        description: "Color for short descriptions, dates, supporter counts, and helper text.",
    },
    {
        key: "border",
        label: "Borders & dividers (Border)",
        description: "Section dividers, input borders, and card borders.",
    },
];

export function ColorPalettePicker({
    lightPalette,
    darkPalette,
    onChangeLight,
    onChangeDark,
}: ColorPalettePickerProps) {
    const brandName = useBrandName();
    const [activeTab, setActiveTab] = useState<"light" | "dark">("light");

    const currentPalette = activeTab === "light" ? lightPalette : darkPalette;
    const updateCurrent = (key: keyof ThemePalette, value: string) => {
        if (activeTab === "light") {
            onChangeLight({ ...lightPalette, [key]: value });
        } else {
            onChangeDark({ ...darkPalette, [key]: value });
        }
    };

    const renderField = (field: ColorFieldMeta) => {
        const val = currentPalette[field.key] || "#000000";

        return (
            <div
                key={field.key}
                className="flex flex-col gap-2 rounded-xl border border-gray-100 bg-gray-50/70 p-3.5 transition-colors hover:border-gray-200 dark:border-gray-800 dark:bg-gray-800/40 dark:hover:border-gray-700"
            >
                <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-gray-800 dark:text-gray-200">
                        {field.label}
                    </label>
                    <span className="text-[0.6875rem] font-mono font-medium text-gray-500 uppercase dark:text-gray-400">
                        {val}
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    {/* Visual Color Trigger */}
                    <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-black/10 shadow-inner">
                        <input
                            type="color"
                            value={val.startsWith("#") ? val : "#000000"}
                            onChange={(e) => updateCurrent(field.key, e.target.value)}
                            className="absolute -inset-2 h-14 w-14 cursor-pointer opacity-0"
                            title="Choose a color"
                        />
                        <div
                            className="h-full w-full"
                            style={{ backgroundColor: val }}
                        />
                    </div>

                    {/* Text Input for exact HEX/RGB */}
                    <input
                        type="text"
                        value={val}
                        onChange={(e) => updateCurrent(field.key, e.target.value)}
                        placeholder="#HEX or rgba()"
                        className="h-9 flex-1 rounded-lg border border-gray-200 bg-white px-3 font-mono text-xs text-gray-900 shadow-sm transition outline-none focus:border-primary focus:ring-1 focus:ring-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                    />
                </div>

                <p className="text-[0.6875rem] leading-tight text-gray-500 dark:text-gray-400">
                    {field.description}
                </p>
            </div>
        );
    };

    return (
        <div className="space-y-6">
            {/* Mode Switcher Tabs */}
            <div className="flex items-center justify-between border-b border-gray-200 pb-4 dark:border-gray-800">
                <div className="flex items-center gap-2">
                    <Palette className="h-5 w-5 text-primary" />
                    <div>
                        <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
                            Customize the palette in detail
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            Set colors separately for Light and Dark mode
                        </p>
                    </div>
                </div>

                <div className="inline-flex rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
                    <button
                        type="button"
                        onClick={() => setActiveTab("light")}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                            activeTab === "light"
                                ? "bg-white text-amber-600 shadow-sm dark:bg-gray-700 dark:text-amber-400"
                                : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                        }`}
                    >
                        <Sun className="h-4 w-4" />
                        Light theme
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("dark")}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                            activeTab === "dark"
                                ? "bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-400"
                                : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                        }`}
                    >
                        <Moon className="h-4 w-4" />
                        Dark theme
                    </button>
                </div>
            </div>

            {/* Section 1: Core Action Colors */}
            <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                    <Sliders className="h-3.5 w-3.5 text-primary" />
                    Action & accent colors
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {BRAND_FIELDS.map(renderField)}
                </div>
            </div>

            <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                    <span className="inline-block h-3.5 w-3.5 rounded-full bg-flat shadow-sm" />
                    Solid utility color (one color, no gradient)
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {SOLID_FIELDS.map(renderField)}
                </div>
            </div>

            {/* Section 2: Signature Colors */}
            <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                    <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 text-[0.5625rem] text-white font-bold">
                        🌱
                    </span>
                    {brandName} signature brand colors
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {getSignatureFields(brandName).map(renderField)}
                </div>
            </div>

            {/* Section 3: Surface & Structure */}
            <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                    <Info className="h-3.5 w-3.5 text-gray-500" />
                    Surface & typography
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {STRUCTURE_FIELDS.map(renderField)}
                </div>
            </div>
        </div>
    );
}
