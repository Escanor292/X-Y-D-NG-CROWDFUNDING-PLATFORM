"use client";

import { COLOR_PRESETS, type ColorConfig, type ColorPreset } from "@/lib/color-shared";
import { Sparkles, Check } from "lucide-react";

interface ColorPresetSelectorProps {
    currentConfig: ColorConfig;
    onSelectPreset: (preset: ColorPreset) => void;
}

export function ColorPresetSelector({ currentConfig, onSelectPreset }: ColorPresetSelectorProps) {
    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-500" />
                <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
                    Suggested palettes (built-in presets)
                </h3>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
                Pick a preset designed by UI/UX specialists, or adjust the color values below yourself.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {COLOR_PRESETS.map((preset) => {
                    const isSelected = currentConfig.presetId === preset.id;
                    const { light } = preset.config;

                    return (
                        <button
                            key={preset.id}
                            type="button"
                            onClick={() => onSelectPreset(preset)}
                            className={`group relative flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                                isSelected
                                    ? "border-primary bg-primary/5 shadow-md ring-2 ring-primary/20 dark:border-primary dark:bg-primary/10"
                                    : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700"
                            }`}
                        >
                            {/* Header & Selected Checkmark */}
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <div className="font-semibold text-gray-900 dark:text-white">
                                        {preset.name}
                                    </div>
                                    <div className="mt-1 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">
                                        {preset.description}
                                    </div>
                                </div>
                                {isSelected && (
                                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-sm">
                                        <Check className="h-3 w-3 stroke-[3]" />
                                    </span>
                                )}
                            </div>

                            {/* Color Swatch Dots */}
                            <div className="mt-4 flex items-center gap-1.5 border-t border-gray-100 pt-3 dark:border-gray-800">
                                <span
                                    className="h-5 w-5 rounded-full border border-black/10 shadow-sm"
                                    style={{ backgroundColor: light.primary }}
                                    title={`Primary: ${light.primary}`}
                                />
                                <span
                                    className="h-5 w-5 rounded-full border border-black/10 shadow-sm"
                                    style={{ backgroundColor: light.pgreen }}
                                    title={`Brand: ${light.pgreen}`}
                                />
                                <span
                                    className="h-5 w-5 rounded-full border border-black/10 shadow-sm"
                                    style={{ backgroundColor: light.secondary }}
                                    title={`Secondary: ${light.secondary}`}
                                />
                                <span
                                    className="h-5 w-5 rounded-full border border-black/10 shadow-sm"
                                    style={{ backgroundColor: light.background }}
                                    title={`Background: ${light.background}`}
                                />
                                <span
                                    className="h-5 w-5 rounded-full border border-black/10 shadow-sm"
                                    style={{ backgroundColor: light.foreground }}
                                    title={`Text: ${light.foreground}`}
                                />
                                <div className="ml-auto flex items-center gap-1">
                                    {preset.tags.map((tag) => (
                                        <span
                                            key={tag}
                                            className="rounded-full bg-gray-100 px-2 py-0.5 text-[0.625rem] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                                        >
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
