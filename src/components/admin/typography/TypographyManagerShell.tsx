"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { TypographyControls } from "./TypographyControls";
import { TypographyLivePreview } from "./TypographyLivePreview";
import { RevisionList } from "./RevisionList";
import type { TypographyConfig, TypographyRevision } from "@/lib/typography-shared";
import { TYPOGRAPHY_PRESETS } from "@/lib/typography-shared";

type TypographyManagerShellProps = {
    initialActive: TypographyConfig;
    initialRevisions: TypographyRevision[];
};

export function TypographyManagerShell({
    initialActive,
    initialRevisions,
}: TypographyManagerShellProps) {
    const router = useRouter();
    const [currentConfig, setCurrentConfig] = useState<TypographyConfig>(initialActive);
    const [activeConfig, setActiveConfig] = useState<TypographyConfig>(initialActive);
    const [revisions, setRevisions] = useState<TypographyRevision[]>(initialRevisions);
    const [applying, setApplying] = useState(false);

    const applyLive = useCallback(async (config: TypographyConfig) => {
        setApplying(true);
        try {
            const res = await fetch("/api/admin/typography", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ config }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "Could not apply font.");
            setActiveConfig(data.active);
            setCurrentConfig(data.active);
            toast.success("Font applied across the marketplace.");
            router.refresh();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not apply font.");
        } finally {
            setApplying(false);
        }
    }, [router]);

    // Polling to detect changes from other Admin sessions (30s interval)
    useEffect(() => {
        const interval = setInterval(async () => {
            try {
                const res = await fetch("/api/admin/typography");
                if (res.ok) {
                    const data = await res.json();
                    const activeChanged = JSON.stringify(data.active) !== JSON.stringify(activeConfig);
                    if (activeChanged) {
                        setActiveConfig(data.active);
                        setRevisions(data.revisions);
                    }
                }
            } catch (error) {
                console.error("Polling error:", error);
            }
        }, 30000);

        return () => clearInterval(interval);
    }, [activeConfig]);

    const handleApplyRevision = useCallback(
        async (revisionId: string) => {
            try {
                const res = await fetch("/api/admin/typography", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ revisionId }),
                });

                if (!res.ok) {
                    const error = await res.json();
                    alert(error.error || "Error applying revision");
                    return;
                }

                const data = await res.json();
                setActiveConfig(data.active);
                setCurrentConfig(data.active);

                // Refresh to re-inject CSS vars server-side
                router.refresh();
            } catch (error) {
                console.error("Apply revision error:", error);
                alert("Connection error. Please try again.");
            }
        },
        [router]
    );

    const handleDeleteRevision = useCallback(async (revisionId: string) => {
        try {
            const res = await fetch(`/api/admin/typography/revision/${revisionId}`, {
                method: "DELETE",
            });

            if (!res.ok) {
                const error = await res.json();
                alert(error.error || "Error deleting revision");
                return;
            }

            const data = await res.json();
            setRevisions(data.revisions);
        } catch (error) {
            console.error("Delete revision error:", error);
            alert("Connection error. Please try again.");
        }
    }, []);

    const handleSaveRevision = useCallback(
        async (name: string) => {
            try {
                const res = await fetch("/api/admin/typography/revision", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name, config: currentConfig }),
                });

                if (!res.ok) {
                    const error = await res.json();
                    alert(error.error || "Error saving revision");
                    return;
                }

                const data = await res.json();
                setRevisions(data.revisions);
            } catch (error) {
                console.error("Save revision error:", error);
                alert("Connection error. Please try again.");
            }
        },
        [currentConfig]
    );

    const handleReset = useCallback(async () => {
        try {
            const res = await fetch("/api/admin/typography", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "reset" }),
            });

            if (!res.ok) {
                const error = await res.json();
                alert(error.error || "Error while resetting");
                return;
            }

            const data = await res.json();
            setActiveConfig(data.active);
            setCurrentConfig(data.active);

            // Refresh to re-inject CSS vars server-side
            router.refresh();
        } catch (error) {
            console.error("Reset error:", error);
            alert("Connection error. Please try again.");
        }
    }, [router]);

    return (
        <div className="grid gap-6 lg:grid-cols-2">
            {/* Controls column */}
            <div className="space-y-6">
                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <h2 className="text-lg font-bold text-dblue dark:text-white">Built-in fonts</h2>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Choose a type pair, preview it on the right, then click Apply platform-wide. You do not need to save a copy first.
                    </p>
                    <div className="mt-4 grid gap-3">
                        {TYPOGRAPHY_PRESETS.map((preset) => {
                            const selected =
                                currentConfig.headingFont === preset.config.headingFont &&
                                currentConfig.bodyFont === preset.config.bodyFont &&
                                currentConfig.fontScale === preset.config.fontScale &&
                                currentConfig.lineHeight === preset.config.lineHeight;
                            return (
                                <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => setCurrentConfig({ ...preset.config })}
                                    className={`rounded-xl border p-4 text-left ${
                                        selected
                                            ? "border-pgreen bg-pgreen/5"
                                            : "border-gray-200 dark:border-gray-700"
                                    }`}
                                >
                                    <span className="block text-sm font-bold text-gray-900 dark:text-white">{preset.name}</span>
                                    <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">{preset.description}</span>
                                </button>
                            );
                        })}
                    </div>
                    <button
                        type="button"
                        disabled={applying}
                        onClick={() => applyLive(currentConfig)}
                        className="mt-4 w-full rounded-xl bg-pgreen px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                    >
                        {applying ? "Applying..." : "Apply platform-wide"}
                    </button>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <h2 className="mb-4 text-lg font-bold text-dblue dark:text-white">Typography settings</h2>
                    <TypographyControls
                        config={currentConfig}
                        onChange={setCurrentConfig}
                        onSave={handleSaveRevision}
                        onReset={handleReset}
                        revisionsCount={revisions.length}
                    />
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <h2 className="mb-4 text-lg font-bold text-dblue dark:text-white">
                        Saved versions ({revisions.length}/10)
                    </h2>
                    <RevisionList
                        revisions={revisions}
                        activeConfig={activeConfig}
                        onApply={handleApplyRevision}
                        onDelete={handleDeleteRevision}
                    />
                </div>
            </div>

            {/* Preview column */}
            <div className="lg:sticky lg:top-6 lg:self-start">
                <TypographyLivePreview config={currentConfig} />
            </div>
        </div>
    );
}
