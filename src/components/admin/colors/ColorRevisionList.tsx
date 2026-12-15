"use client";

import { type ColorRevision, type ColorConfig } from "@/lib/color-shared";
import { History, CheckCircle, Trash2, ArrowRight, Eye } from "lucide-react";

interface ColorRevisionListProps {
    revisions: ColorRevision[];
    activeConfig: ColorConfig;
    onApplyRevision: (revision: ColorRevision) => void;
    onPreviewRevision: (revision: ColorRevision) => void;
    onDeleteRevision: (id: string) => void;
}

export function ColorRevisionList({
    revisions,
    activeConfig,
    onApplyRevision,
    onPreviewRevision,
    onDeleteRevision,
}: ColorRevisionListProps) {
    if (revisions.length === 0) {
        return (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 p-8 text-center dark:border-gray-800 dark:bg-gray-900/50">
                <History className="mx-auto h-8 w-8 text-gray-400" />
                <h4 className="mt-2 text-sm font-bold text-gray-700 dark:text-gray-300">
                    No saved versions yet
                </h4>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    When you find a palette you like, press "Save new record" to keep the history and restore it later.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <History className="h-5 w-5 text-gray-500" />
                    <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
                        Saved history ({revisions.length}/20)
                    </h3>
                </div>
                <span className="text-xs text-gray-400">
                    Newest first
                </span>
            </div>

            <div className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white shadow-sm dark:divide-gray-800 dark:border-gray-800 dark:bg-gray-900">
                {revisions.map((rev) => {
                    const isActive = JSON.stringify(rev.config) === JSON.stringify(activeConfig);
                    const formattedDate = new Date(rev.createdAt).toLocaleString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                    });

                    return (
                        <div
                            key={rev.id}
                            className="flex flex-col gap-3 p-4 transition-colors hover:bg-gray-50/70 sm:flex-row sm:items-center sm:justify-between dark:hover:bg-gray-800/40"
                        >
                            <div className="flex items-start gap-3">
                                {/* Color Swatch Preview Dot */}
                                <div className="mt-0.5 flex -space-x-1">
                                    <span
                                        className="inline-block h-6 w-6 rounded-full border-2 border-white shadow-sm dark:border-gray-900"
                                        style={{ backgroundColor: rev.config.light.primary }}
                                        title={`Light Primary: ${rev.config.light.primary}`}
                                    />
                                    <span
                                        className="inline-block h-6 w-6 rounded-full border-2 border-white shadow-sm dark:border-gray-900"
                                        style={{ backgroundColor: rev.config.light.pgreen }}
                                        title={`Light pgreen: ${rev.config.light.pgreen}`}
                                    />
                                    <span
                                        className="inline-block h-6 w-6 rounded-full border-2 border-white shadow-sm dark:border-gray-900"
                                        style={{ backgroundColor: rev.config.light.flat }}
                                        title={`Solid color: ${rev.config.light.flat}`}
                                    />
                                    <span
                                        className="inline-block h-6 w-6 rounded-full border-2 border-white shadow-sm dark:border-gray-900"
                                        style={{ backgroundColor: rev.config.dark.background }}
                                        title={`Dark Background: ${rev.config.dark.background}`}
                                    />
                                </div>

                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-gray-900 dark:text-white">
                                            {rev.name}
                                        </span>
                                        {isActive && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[0.6875rem] font-bold text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                                                <CheckCircle className="h-3 w-3" />
                                                Active
                                            </span>
                                        )}
                                    </div>
                                    <div className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                                        Created: {formattedDate} • Preset: {rev.config.presetId}
                                    </div>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-2 self-end sm:self-auto">
                                <button
                                    type="button"
                                    onClick={() => onPreviewRevision(rev)}
                                    className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                                    title="Preview this setup on the canvas above"
                                >
                                    <Eye className="h-3.5 w-3.5" />
                                    Early access
                                </button>

                                {!isActive && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => onApplyRevision(rev)}
                                            className="inline-flex items-center gap-1 rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:opacity-90"
                                            title="Apply this setup platform-wide now"
                                        >
                                            <ArrowRight className="h-3.5 w-3.5" />
                                            Apply
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => onDeleteRevision(rev.id)}
                                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-gray-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                            title="Delete this save"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
