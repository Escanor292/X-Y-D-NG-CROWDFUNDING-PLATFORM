"use client";

import { useEffect, useState } from "react";
import { HEADING_FONT_OPTIONS, BODY_FONT_OPTIONS } from "@/lib/typography-shared";
import type { HeadingFontKey, BodyFontKey } from "@/lib/typography-shared";
import {
    POPULAR_GOOGLE_FONTS,
    extractGoogleFontName,
    loadGoogleFontInBrowser,
    getGoogleFontFamilyCss,
} from "@/lib/fonts/google-fonts";
import { Plus, Search, Check, Sparkles } from "lucide-react";

type FontSelectorProps = {
    type: "heading" | "body";
    value: HeadingFontKey | BodyFontKey;
    onChange: (value: HeadingFontKey | BodyFontKey) => void;
};

export function FontSelector({ type, value, onChange }: FontSelectorProps) {
    const options = type === "heading" ? HEADING_FONT_OPTIONS : BODY_FONT_OPTIONS;
    const [customFontInput, setCustomFontInput] = useState("");
    const [showCustomInput, setShowCustomInput] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    // Detect if current value is outside built-in options
    const isBuiltin = options.some((opt) => opt.key === value);
    const customFontName = !isBuiltin ? extractGoogleFontName(value) : null;

    useEffect(() => {
        if (customFontName) {
            loadGoogleFontInBrowser(customFontName);
        }
    }, [customFontName]);

    const handleApplyCustomFont = (nameToApply?: string) => {
        const raw = nameToApply || customFontInput;
        const clean = extractGoogleFontName(raw);
        if (!clean) {
            setErrorMessage("Font name is invalid or contains special characters.");
            return;
        }
        setErrorMessage("");
        loadGoogleFontInBrowser(clean);
        onChange(clean as HeadingFontKey | BodyFontKey);
        setCustomFontInput("");
    };

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {type === "heading" ? "Heading font" : "Body font"}
                </label>
                <button
                    type="button"
                    onClick={() => setShowCustomInput(!showCustomInput)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-pgreen hover:underline dark:text-emerald-400"
                >
                    <Plus size={14} />
                    {showCustomInput ? "Close add font" : "Add a Google font"}
                </button>
            </div>

            {/* Custom Google Font Input Box */}
            {showCustomInput && (
                <div className="rounded-xl border border-dashed border-pgreen/60 bg-pgreen/5 p-3.5 space-y-2.5 dark:border-emerald-500/40 dark:bg-emerald-950/20">
                    <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                        Enter a font name from <a href="https://fonts.google.com" target="_blank" rel="noreferrer" className="text-pgreen underline">Google Fonts</a> (1,500+ free fonts):
                    </div>
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <input
                                type="text"
                                value={customFontInput}
                                onChange={(e) => {
                                    setCustomFontInput(e.target.value);
                                    if (errorMessage) setErrorMessage("");
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                                        e.preventDefault();
                                        handleApplyCustomFont();
                                    }
                                }}
                                placeholder="e.g. Dancing Script, Oswald, Comfortaa, Cinzel..."
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 placeholder-gray-400 focus:border-pgreen focus:outline-none focus:ring-1 focus:ring-pgreen dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() => handleApplyCustomFont()}
                            className="rounded-lg bg-pgreen px-4 py-2 text-xs font-bold text-white shadow hover:bg-pgreen/90 transition"
                        >
                            Apply
                        </button>
                    </div>

                    {errorMessage && (
                        <p className="text-xs font-medium text-red-600 dark:text-red-400">{errorMessage}</p>
                    )}

                    {/* Quick popular recommendations */}
                    <div className="space-y-1 pt-1">
                        <div className="flex items-center gap-1 text-[0.6875rem] font-semibold text-gray-500 dark:text-gray-400">
                            <Sparkles size={12} className="text-amber-500" />
                            Popular suggestions:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {POPULAR_GOOGLE_FONTS.slice(0, 8).map((f) => (
                                <button
                                    key={f.name}
                                    type="button"
                                    onClick={() => handleApplyCustomFont(f.name)}
                                    className="rounded-md border border-gray-200 bg-white px-2 py-0.5 text-xs font-medium text-gray-700 hover:border-pgreen hover:text-pgreen dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                                >
                                    {f.name}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* If currently selected is a custom font, show it on top as selected */}
            {customFontName && (
                <div
                    className="rounded-lg border-2 border-pgreen bg-pgreen/10 p-3 shadow-sm dark:border-emerald-500 dark:bg-emerald-950/30"
                    style={{ fontFamily: getGoogleFontFamilyCss(customFontName) }}
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <span className="text-xs uppercase font-bold tracking-wider text-pgreen dark:text-emerald-400">
                                Custom Google font
                            </span>
                            <div className="text-lg font-bold text-gray-900 dark:text-white">
                                {customFontName}
                            </div>
                        </div>
                        <span className="rounded-full bg-pgreen px-2.5 py-1 text-xs font-bold text-white">
                            In use ✓
                        </span>
                    </div>
                </div>
            )}

            {/* Standard built-in options */}
            <div className="grid gap-2">
                {options.map((option) => {
                    const isSelected = value === option.key;
                    return (
                        <button
                            key={option.key}
                            type="button"
                            onClick={() => onChange(option.key as HeadingFontKey | BodyFontKey)}
                            className={`rounded-lg border-2 px-4 py-3 text-left transition-all ${isSelected
                                ? "border-pgreen bg-pgreen/5 shadow-sm dark:border-emerald-500 dark:bg-emerald-950/20"
                                : "border-gray-200 bg-white hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-gray-600"
                                }`}
                            style={{ fontFamily: option.variable }}
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-lg font-semibold" style={{ fontFamily: option.variable }}>
                                    {option.label}
                                </span>
                                {isSelected && (
                                    <span className="rounded-full bg-pgreen px-2 py-0.5 text-xs font-bold text-white">
                                        ✓
                                    </span>
                                )}
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
