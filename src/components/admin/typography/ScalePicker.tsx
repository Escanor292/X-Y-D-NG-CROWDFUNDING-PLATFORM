"use client";

import { VALID_SCALES } from "@/lib/typography-shared";

type ScalePickerProps = {
    value: number;
    onChange: (value: number) => void;
};

export function ScalePicker({ value, onChange }: ScalePickerProps) {
    return (
        <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Page-wide type size
            </label>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {VALID_SCALES.map((scale) => {
                    const isSelected = value === scale;
                    const percentage = Math.round(scale * 100);
                    return (
                        <button
                            key={scale}
                            type="button"
                            onClick={() => onChange(scale)}
                            className={`rounded-lg border-2 px-3 py-2 text-center text-sm font-semibold transition-all ${isSelected
                                ? "border-pgreen bg-pgreen/5 text-pgreen"
                                : "border-gray-200 bg-white hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-gray-600 dark:text-gray-300"
                                }`}
                        >
                            {percentage}%
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
