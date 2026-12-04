"use client";

import { VALID_LINE_HEIGHTS, type LineHeight } from "@/lib/typography-shared";

type LineHeightPickerProps = {
    value: LineHeight;
    onChange: (value: LineHeight) => void;
};

const LINE_HEIGHT_LABELS: Record<LineHeight, string> = {
    1.4: "Strict",
    1.6: "Standard",
    1.8: "Airy",
};

export function LineHeightPicker({ value, onChange }: LineHeightPickerProps) {
    return (
        <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Line spacing
            </label>
            <div className="grid grid-cols-3 gap-2">
                {VALID_LINE_HEIGHTS.map((lh) => {
                    const isSelected = value === lh;
                    return (
                        <button
                            key={lh}
                            type="button"
                            onClick={() => onChange(lh)}
                            className={`rounded-lg border-2 px-4 py-3 text-center transition-all ${isSelected
                                ? "border-pgreen bg-pgreen/5"
                                : "border-gray-200 bg-white hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-gray-600"
                                }`}
                        >
                            <div className="text-lg font-bold text-dblue dark:text-white">{lh}</div>
                            <div className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                                {LINE_HEIGHT_LABELS[lh]}
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
