"use client";

import { useState } from "react";
import { FontSelector } from "./FontSelector";
import { ScalePicker } from "./ScalePicker";
import { LineHeightPicker } from "./LineHeightPicker";
import type { TypographyConfig } from "@/lib/typography-shared";
import { RefreshCcw, Save } from "lucide-react";

type TypographyControlsProps = {
    config: TypographyConfig;
    onChange: (config: TypographyConfig) => void;
    onSave: (name: string) => Promise<void>;
    onReset: () => Promise<void>;
    revisionsCount: number;
};

export function TypographyControls({
    config,
    onChange,
    onSave,
    onReset,
    revisionsCount,
}: TypographyControlsProps) {
    const [revisionName, setRevisionName] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [isResetting, setIsResetting] = useState(false);

    const canSave = revisionName.trim().length > 0 && revisionsCount < 10;

    const handleSave = async () => {
        if (!canSave) return;
        setIsSaving(true);
        try {
            await onSave(revisionName.trim());
            setRevisionName("");
        } finally {
            setIsSaving(false);
        }
    };

    const handleReset = async () => {
        setIsResetting(true);
        try {
            await onReset();
        } finally {
            setIsResetting(false);
        }
    };

    return (
        <div className="space-y-6">
            <FontSelector
                type="heading"
                value={config.headingFont}
                onChange={(value) =>
                    onChange({ ...config, headingFont: value as typeof config.headingFont })
                }
            />

            <FontSelector
                type="body"
                value={config.bodyFont}
                onChange={(value) => onChange({ ...config, bodyFont: value as typeof config.bodyFont })}
            />

            <ScalePicker
                value={config.fontScale}
                onChange={(value) => onChange({ ...config, fontScale: value })}
            />

            <LineHeightPicker
                value={config.lineHeight}
                onChange={(value) => onChange({ ...config, lineHeight: value })}
            />

            {/* Save revision form */}
            <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Save current configuration
                </label>
                <input
                    type="text"
                    value={revisionName}
                    onChange={(e) => setRevisionName(e.target.value)}
                    placeholder="Preset name (max 50 characters)"
                    maxLength={50}
                    disabled={revisionsCount >= 10}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-pgreen focus:outline-none focus:ring-1 focus:ring-pgreen disabled:cursor-not-allowed disabled:bg-gray-100 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:disabled:bg-gray-700"
                />
                {revisionsCount >= 10 ? (
                    <p className="text-xs text-red-600 dark:text-red-400">
                        You have reached the maximum of 10 saved presets. Delete an older one to create a new one.
                    </p>
                ) : (
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        A new preset is not activated automatically. Click "Apply" to activate it.
                    </p>
                )}
                <button
                    type="button"
                    onClick={handleSave}
                    disabled={!canSave || isSaving}
                    className="w-full rounded-lg bg-pgreen px-4 py-2 font-semibold text-white transition-colors hover:bg-pgreen/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isSaving ? (
                        "Saving..."
                    ) : (
                        <>
                            <Save className="mr-2 inline h-4 w-4" />
                            Save new preset
                        </>
                    )}
                </button>
            </div>

            {/* Reset button */}
            <button
                type="button"
                onClick={handleReset}
                disabled={isResetting}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
            >
                {isResetting ? (
                    "Resetting..."
                ) : (
                    <>
                        <RefreshCcw className="mr-2 inline h-4 w-4" />
                        Restore defaults
                    </>
                )}
            </button>
        </div>
    );
}
