"use client";

import { useState } from "react";
import type { TypographyRevision, TypographyConfig } from "@/lib/typography-shared";
import { Trash2, Check } from "lucide-react";

type RevisionListProps = {
    revisions: TypographyRevision[];
    activeConfig: TypographyConfig;
    onApply: (revisionId: string) => Promise<void>;
    onDelete: (revisionId: string) => Promise<void>;
};

export function RevisionList({ revisions, activeConfig, onApply, onDelete }: RevisionListProps) {
    if (revisions.length === 0) {
        return (
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-6 text-center text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-400">
                No saved presets yet. Create your first preset to manage typography configurations.
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {revisions.map((revision) => {
                const isActive = JSON.stringify(revision.config) === JSON.stringify(activeConfig);
                return (
                    <RevisionItem
                        key={revision.id}
                        revision={revision}
                        isActive={isActive}
                        onApply={onApply}
                        onDelete={onDelete}
                    />
                );
            })}
        </div>
    );
}

type RevisionItemProps = {
    revision: TypographyRevision;
    isActive: boolean;
    onApply: (revisionId: string) => Promise<void>;
    onDelete: (revisionId: string) => Promise<void>;
};

function RevisionItem({ revision, isActive, onApply, onDelete }: RevisionItemProps) {
    const [isApplying, setIsApplying] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleApply = async () => {
        if (isActive) return;
        setIsApplying(true);
        try {
            await onApply(revision.id);
        } finally {
            setIsApplying(false);
        }
    };

    const handleDelete = async () => {
        if (isActive) return;

        const confirmed = confirm(`Delete preset "${revision.name}"?`);
        if (!confirmed) return;

        setIsDeleting(true);
        try {
            await onDelete(revision.id);
        } finally {
            setIsDeleting(false);
        }
    };

    const createdDate = new Date(revision.createdAt).toLocaleString("vi-VN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    });

    return (
        <div
            className={`rounded-lg border-2 p-4 transition-all ${isActive
                ? "border-pgreen bg-pgreen/5"
                : "border-gray-200 bg-white hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-gray-600"
                }`}
        >
            <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <h4 className="truncate font-semibold text-dblue dark:text-white">
                            {revision.name}
                        </h4>
                        {isActive && (
                            <span className="shrink-0 rounded-full bg-pgreen px-2 py-0.5 text-xs font-bold text-white">
                                In use
                            </span>
                        )}
                    </div>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{createdDate}</p>
                </div>
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={handleApply}
                        disabled={isActive || isApplying}
                        className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${isActive
                            ? "cursor-not-allowed bg-gray-100 text-gray-400 dark:bg-gray-700"
                            : "bg-pgreen text-white hover:bg-pgreen/90 disabled:opacity-50"
                            }`}
                    >
                        {isApplying ? "Applying..." : <><Check className="mr-1 inline h-4 w-4" />Apply</>}
                    </button>
                    <button
                        type="button"
                        onClick={handleDelete}
                        disabled={isActive || isDeleting}
                        title={isActive ? "Could not delete the active revision" : "Delete save"}
                        className={`rounded-lg px-2 py-1.5 text-sm transition-colors ${isActive
                            ? "cursor-not-allowed text-gray-300 dark:text-gray-600"
                            : "text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950"
                            }`}
                    >
                        <Trash2 className="h-4 w-4" />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg bg-gray-50 p-3 text-xs dark:bg-gray-900">
                <div>
                    <span className="text-gray-500 dark:text-gray-400">Title:</span>{" "}
                    <span className="font-semibold text-dblue dark:text-white">
                        {revision.config.headingFont}
                    </span>
                </div>
                <div>
                    <span className="text-gray-500 dark:text-gray-400">Content:</span>{" "}
                    <span className="font-semibold text-dblue dark:text-white">
                        {revision.config.bodyFont}
                    </span>
                </div>
                <div>
                    <span className="text-gray-500 dark:text-gray-400">Scale:</span>{" "}
                    <span className="font-semibold text-dblue dark:text-white">
                        {Math.round(revision.config.fontScale * 100)}%
                    </span>
                </div>
                <div>
                    <span className="text-gray-500 dark:text-gray-400">Line height:</span>{" "}
                    <span className="font-semibold text-dblue dark:text-white">
                        {revision.config.lineHeight}
                    </span>
                </div>
            </div>
        </div>
    );
}
