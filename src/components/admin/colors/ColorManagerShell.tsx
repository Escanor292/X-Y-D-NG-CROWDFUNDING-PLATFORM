"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
    buildColorCssVars,
    type ColorConfig,
    type ColorRevision,
    type ColorPreset,
} from "@/lib/color-shared";
import { ColorPresetSelector } from "./ColorPresetSelector";
import { ColorPalettePicker } from "./ColorPalettePicker";
import { ColorLivePreview } from "./ColorLivePreview";
import { ColorRevisionList } from "./ColorRevisionList";
import { ButtonModeManager } from "./ButtonModeManager";
import {
    ButtonVariantColorEditor,
    type ButtonEditorSection,
} from "./ButtonVariantColorEditor";
import {
    Save,
    RotateCcw,
    BookmarkPlus,
    Check,
    AlertCircle,
    Loader2,
    X,
} from "lucide-react";
import { toast } from "sonner";
import { useBrandName } from "@/i18n";

interface ColorManagerShellProps {
    initialActive: ColorConfig;
    initialRevisions: ColorRevision[];
}

export function ColorManagerShell({
    initialActive,
    initialRevisions,
}: ColorManagerShellProps) {
    const brandName = useBrandName();
    const router = useRouter();
    const [activeConfig, setActiveConfig] = useState<ColorConfig>(initialActive);
    const [currentConfig, setCurrentConfig] = useState<ColorConfig>(initialActive);
    const [revisions, setRevisions] = useState<ColorRevision[]>(initialRevisions);
    const [editorThemeMode, setEditorThemeMode] = useState<"light" | "dark">("light");
    const [selectedButtonSection, setSelectedButtonSection] =
        useState<ButtonEditorSection | null>(null);

    // Operation states
    const [isApplying, setIsApplying] = useState(false);
    const [isResetting, setIsResetting] = useState(false);
    const [isSavingRev, setIsSavingRev] = useState(false);
    const [showSaveModal, setShowSaveModal] = useState(false);
    const [revisionNameInput, setRevisionNameInput] = useState("");

    const hasUnsavedChanges =
        JSON.stringify(currentConfig) !== JSON.stringify(activeConfig);

    /** Immediately sync <style id="color-vars"> & html[data-button-mode] so Navbar/Admin reflect live changes. */
    const applyLiveColorVars = (config: ColorConfig) => {
        if (typeof document === "undefined") return;
        const styleEl = document.getElementById("color-vars");
        if (styleEl) {
            styleEl.textContent = buildColorCssVars(config);
        }
        document.documentElement.setAttribute(
            "data-button-mode",
            config.buttonMode || "gradient"
        );
    };

    const jumpToButtonSection = (section: ButtonEditorSection) => {
        setSelectedButtonSection(section);
        const targetId =
            section === "badges"
                ? "btn-editor-badges"
                : section === "input"
                ? "btn-editor-input"
                : `btn-editor-${section}`;
        document.getElementById(targetId)?.scrollIntoView({
            behavior: "smooth",
            block: "center",
        });
    };

    // Apply current configuration to the platform
    const handleApplyConfig = async (configToApply = currentConfig) => {
        setIsApplying(true);
        try {
            const res = await fetch("/api/admin/colors", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ config: configToApply }),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || "Could not apply the color settings.");
            }

            const data = await res.json();
            setActiveConfig(data.active);
            setCurrentConfig(data.active);
            applyLiveColorVars(data.active);
            router.refresh();
            toast.success("New color palette applied across the marketplace!");
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : "Something went wrong";
            toast.error(msg);
        } finally {
            setIsApplying(false);
        }
    };

    // Apply directly from a revision
    const handleApplyRevision = async (rev: ColorRevision) => {
        setIsApplying(true);
        try {
            const res = await fetch("/api/admin/colors", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ revisionId: rev.id }),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || "Could not apply this saved version.");
            }

            const data = await res.json();
            setActiveConfig(data.active);
            setCurrentConfig(data.active);
            applyLiveColorVars(data.active);
            router.refresh();
            toast.success(`Applied saved palette "${rev.name}".`);
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : "Something went wrong";
            toast.error(msg);
        } finally {
            setIsApplying(false);
        }
    };

    // Reset to platform defaults
    const handleReset = async () => {
        if (!confirm(`Reset the color palette to ${brandName}'s original defaults?`)) {
            return;
        }

        setIsResetting(true);
        try {
            const res = await fetch("/api/admin/colors", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "reset" }),
            });

            if (!res.ok) {
                throw new Error("Could not reset the color palette.");
            }

            const data = await res.json();
            setActiveConfig(data.active);
            setCurrentConfig(data.active);
            applyLiveColorVars(data.active);
            router.refresh();
            toast.success("Color palette reset to the original default!");
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : "Something went wrong";
            toast.error(msg);
        } finally {
            setIsResetting(false);
        }
    };

    // Save current config as a new revision
    const handleSaveRevision = async () => {
        if (!revisionNameInput.trim()) {
            toast.error("Please enter a name for this save.");
            return;
        }

        setIsSavingRev(true);
        try {
            const res = await fetch("/api/admin/colors/revision", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: revisionNameInput.trim(),
                    config: currentConfig,
                }),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || "Could not save the record.");
            }

            const data = await res.json();
            setRevisions(data.revisions);
            setShowSaveModal(false);
            setRevisionNameInput("");
            toast.success("New color preset saved!");
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : "Something went wrong";
            toast.error(msg);
        } finally {
            setIsSavingRev(false);
        }
    };

    // Delete a revision
    const handleDeleteRevision = async (id: string) => {
        if (!confirm("Delete this saved version from history?")) {
            return;
        }

        try {
            const res = await fetch(`/api/admin/colors/revision/${id}`, {
                method: "DELETE",
            });

            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || "Could not delete the saved version.");
            }

            const data = await res.json();
            setRevisions(data.revisions);
            toast.success("Preset deleted!");
        } catch (error: unknown) {
            const msg = error instanceof Error ? error.message : "Something went wrong";
            toast.error(msg);
        }
    };

    // Select preset handler
    const handleSelectPreset = (preset: ColorPreset) => {
        setCurrentConfig({
            presetId: preset.id,
            buttonMode: currentConfig.buttonMode || "gradient",
            light: { ...preset.config.light },
            dark: { ...preset.config.dark },
        });
        toast.success(`Selected preset: ${preset.name}`);
    };

    return (
        <div className="space-y-8">
            {/* Action Bar & Notification */}
            <div className="sticky top-4 z-20 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-gray-200 bg-white/95 p-4 shadow-lg backdrop-blur-md dark:border-gray-800 dark:bg-gray-900/95">
                <div className="flex items-center gap-3">
                    <span
                        className="flex h-10 w-10 items-center justify-center rounded-2xl border text-white shadow-sm"
                        style={{ backgroundColor: currentConfig.light.primary }}
                    >
                        🎨
                    </span>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-gray-900 dark:text-white">
                                Platform color palette
                            </span>
                            {hasUnsavedChanges ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
                                    <AlertCircle className="h-3.5 w-3.5" />
                                    Unapplied changes
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                                    <Check className="h-3.5 w-3.5" />
                                    Syncing
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            Preset being edited: <span className="font-semibold text-gray-700 dark:text-gray-300">{currentConfig.presetId}</span>
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={handleReset}
                        disabled={isResetting || isApplying}
                        className="inline-flex items-center gap-1.5 rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                        title={`Reset everything to ${brandName} defaults`}
                    >
                        <RotateCcw className={`h-4 w-4 ${isResetting ? "animate-spin" : ""}`} />
                        Default
                    </button>

                    <button
                        type="button"
                        onClick={() => setShowSaveModal(true)}
                        disabled={isSavingRev || isApplying}
                        className="inline-flex items-center gap-1.5 rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                        title="Save the current color settings as a record (Revision)"
                    >
                        <BookmarkPlus className="h-4 w-4 text-primary" />
                        Save record
                    </button>

                    <button
                        type="button"
                        onClick={() => handleApplyConfig()}
                        disabled={isApplying || !hasUnsavedChanges}
                        className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-xs font-bold text-white shadow-md transition hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isApplying ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Applying...
                            </>
                        ) : (
                            <>
                                <Save className="h-4 w-4" />
                                Apply platform-wide
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Live Interactive Preview Canvas */}
            <ColorLivePreview
                config={currentConfig}
                themeMode={editorThemeMode}
                onChangeThemeMode={setEditorThemeMode}
                onSelectElement={jumpToButtonSection}
            />

            {/* Tùy chỉnh màu chi tiết 5 nút, 3 nhãn & ô nhập */}
            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <ButtonVariantColorEditor
                    lightPalette={currentConfig.light}
                    darkPalette={currentConfig.dark}
                    buttonMode={currentConfig.buttonMode || "gradient"}
                    themeMode={editorThemeMode}
                    activeSection={selectedButtonSection}
                    onChangeThemeMode={setEditorThemeMode}
                    onChangeLight={(light) =>
                        setCurrentConfig({ ...currentConfig, light, presetId: "custom" })
                    }
                    onChangeDark={(dark) =>
                        setCurrentConfig({ ...currentConfig, dark, presetId: "custom" })
                    }
                />
            </div>

            {/* Chế độ Nút bấm & Kiểm kê toàn hệ thống */}
            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <ButtonModeManager
                    buttonMode={currentConfig.buttonMode || "gradient"}
                    lightPalette={currentConfig.light}
                    onChangeMode={(mode) =>
                        setCurrentConfig({ ...currentConfig, buttonMode: mode })
                    }
                />
            </div>

            {/* Presets Selection */}
            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <ColorPresetSelector
                    currentConfig={currentConfig}
                    onSelectPreset={handleSelectPreset}
                />
            </div>

            {/* Detailed Palette Customizer */}
            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <ColorPalettePicker
                    lightPalette={currentConfig.light}
                    darkPalette={currentConfig.dark}
                    onChangeLight={(light) =>
                        setCurrentConfig({ ...currentConfig, light, presetId: "custom" })
                    }
                    onChangeDark={(dark) =>
                        setCurrentConfig({ ...currentConfig, dark, presetId: "custom" })
                    }
                />
            </div>

            {/* Revisions History List */}
            <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <ColorRevisionList
                    revisions={revisions}
                    activeConfig={activeConfig}
                    onApplyRevision={handleApplyRevision}
                    onPreviewRevision={(rev) => {
                        setCurrentConfig(rev.config);
                        toast.success(`Previewing: "${rev.name}"`);
                    }}
                    onDeleteRevision={handleDeleteRevision}
                />
            </div>

            {/* Modal: Save Revision */}
            {showSaveModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-gray-900">
                        <div className="flex items-center justify-between border-b border-gray-100 pb-3 dark:border-gray-800">
                            <h4 className="font-bold text-gray-900 dark:text-white">
                                Save a color revision
                            </h4>
                            <button
                                type="button"
                                onClick={() => setShowSaveModal(false)}
                                className="rounded-lg p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="mt-4 space-y-4">
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Give this palette a memorable name so you can switch back to it or restore it later.
                            </p>

                            <div>
                                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                                    Revision name
                                </label>
                                <input
                                    type="text"
                                    placeholder="Example: Lunar New Year — emerald green"
                                    value={revisionNameInput}
                                    onChange={(e) => setRevisionNameInput(e.target.value)}
                                    className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm text-gray-900 shadow-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                                    autoFocus
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowSaveModal(false)}
                                    className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSaveRevision}
                                    disabled={isSavingRev || !revisionNameInput.trim()}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-90 disabled:opacity-50"
                                >
                                    {isSavingRev ? (
                                        <>
                                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            Saving...
                                        </>
                                    ) : (
                                        "Save record"
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
