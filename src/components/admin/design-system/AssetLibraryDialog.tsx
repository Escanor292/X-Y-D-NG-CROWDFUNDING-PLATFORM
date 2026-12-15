"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ImagePlus, Loader2, Lock, Search, Trash2, X } from "lucide-react";
import type { BrandAsset, LibraryKind } from "@/lib/brand-library";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-shared";
import { SiteLogo } from "@/components/layout/SiteLogo";

const TABS: { id: LibraryKind; label: string }[] = [
    { id: "logo", label: "Logo" },
    { id: "icon", label: "Profile photo" },
    { id: "hero", label: "Card image" },
];

function thumb(asset: BrandAsset) {
    if (asset.kind === "logo" && !asset.url) return <SiteLogo />;
    if (asset.kind === "icon" && !asset.url) {
        return <img src="/brand/default-icon.svg" alt="" className="h-14 w-14 rounded-lg object-cover" />;
    }
    return (
        <img
            src={asset.url || ""}
            alt=""
            className={`max-h-16 w-full object-contain ${asset.kind === "hero" ? "h-24 rounded-lg object-cover" : "h-14"}`}
        />
    );
}

export function AssetLibraryDialog({
    open,
    kind,
    items,
    selectedUrl,
    usedHeroUrls,
    brandName = DEFAULT_BRAND_NAME,
    busy,
    onKind,
    onClose,
    onSelect,
    onAdd,
    onRename,
    onWordmark,
    onDelete,
}: {
    open: boolean;
    kind: LibraryKind;
    items: BrandAsset[];
    selectedUrl: string | null;
    usedHeroUrls: string[];
    brandName?: string;
    busy: boolean;
    onKind: (kind: LibraryKind) => void;
    onClose: () => void;
    onSelect: (asset: BrandAsset) => void;
    onAdd: (input: { url: string; title: string; file?: File; hideWordmark: boolean }) => Promise<void>;
    onRename: (id: string, title: string) => Promise<void>;
    onWordmark: (id: string, hideWordmark: boolean) => Promise<void>;
    onDelete: (asset: BrandAsset) => Promise<void>;
}) {
    const [query, setQuery] = useState("");
    const [title, setTitle] = useState("");
    const [url, setUrl] = useState("");
    const [hideWordmark, setHideWordmark] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => setMounted(true), []);
    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    const visible = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return items.filter((item) => {
            if (item.kind !== kind) return false;
            return !needle || item.title.toLowerCase().includes(needle);
        });
    }, [items, kind, query]);

    if (!open || !mounted) return null;

    const submit = async (file?: File) => {
        try {
            await onAdd({ url: url.trim(), title: title.trim(), file, hideWordmark });
            setTitle("");
            setUrl("");
            setHideWordmark(false);
        } catch {
            /* the error was already reported outside */
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label="Image library">
            <button type="button" aria-label="Close library" className="absolute inset-0" onClick={onClose} />
            <div className="relative flex max-h-[min(44rem,92vh)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900">
                <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-white/10">
                    <div>
                        <h2 className="font-display text-lg font-bold text-dblue dark:text-white">Image library</h2>
                        <p className="mt-0.5 text-sm text-gray-500 dark:text-slate-400">
                            Select images to add to the draft, then click Apply on the page. Uploaded images can be renamed or deleted. Built-in images stay.
                        </p>
                    </div>
                    <button type="button" onClick={onClose} className="rounded-lg p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10" aria-label="Close">
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 px-5 py-3 dark:border-white/10">
                    {TABS.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => onKind(tab.id)}
                            className={`rounded-full px-3 py-1 text-sm font-semibold ${
                                kind === tab.id ? "bg-pgreen text-white" : "bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-slate-200"
                            }`}
                        >
                            {tab.label}
                            <span className="ml-1 opacity-70">{items.filter((item) => item.kind === tab.id).length}</span>
                        </button>
                    ))}
                    <label className="ml-auto flex min-w-40 flex-1 items-center gap-2 rounded-xl border border-gray-200 px-3 py-1.5 text-sm dark:border-white/10 sm:max-w-xs">
                        <Search className="h-4 w-4 text-gray-400" />
                        <input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search inventory"
                            className="w-full bg-transparent outline-none"
                        />
                    </label>
                </div>

                <div className="grid flex-1 grid-cols-2 gap-3 overflow-y-auto p-5 sm:grid-cols-3">
                    {visible.map((asset) => {
                        const active = asset.kind === "hero"
                            ? Boolean(asset.url && usedHeroUrls.includes(asset.url))
                            : (asset.url || null) === (selectedUrl || null);
                        return (
                            <article key={asset.id} className={`flex flex-col rounded-xl border p-3 ${active ? "border-pgreen bg-pgreen/5" : "border-gray-200 dark:border-white/10"}`}>
                                <button type="button" onClick={() => onSelect(asset)} className="flex min-h-16 items-center justify-center rounded-lg bg-cream px-2 py-2 dark:bg-white/5">
                                    {thumb(asset)}
                                </button>
                                {asset.locked ? (
                                    <p className="mt-2 flex items-center gap-1 text-sm font-semibold text-gray-800 dark:text-slate-100">
                                        <Lock className="h-3.5 w-3.5 text-gray-400" />
                                        {asset.title}
                                    </p>
                                ) : (
                                    <input
                                        defaultValue={asset.title}
                                        key={`${asset.id}-${asset.title}`}
                                        onBlur={(event) => {
                                            const next = event.target.value.trim();
                                            if (next && next !== asset.title) void onRename(asset.id, next);
                                        }}
                                        className="mt-2 w-full rounded-lg border border-transparent bg-transparent px-1 text-sm font-semibold outline-none focus:border-gray-200 dark:focus:border-white/10"
                                        aria-label="Image name"
                                    />
                                )}
                                {asset.kind === "logo" && !asset.locked && (
                                    <label className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                                        <input
                                            type="checkbox"
                                            checked={asset.hideWordmark}
                                            onChange={(event) => void onWordmark(asset.id, event.target.checked)}
                                        />
                                        Image already includes text
                                    </label>
                                )}
                                <div className="mt-2 flex items-center gap-2">
                                    <button type="button" onClick={() => onSelect(asset)} className="flex-1 rounded-lg bg-slate-900 px-2 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-slate-900">
                                        {asset.kind === "hero" ? "Use this image" : (active ? "In use" : "Use this image")}
                                    </button>
                                    {!asset.locked && (
                                        <button type="button" aria-label="Remove from library" onClick={() => void onDelete(asset)} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40">
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                    {visible.length === 0 && (
                        <p className="col-span-full py-8 text-center text-sm text-gray-500">No matching images in this library.</p>
                    )}
                </div>

                <form
                    className="grid gap-2 border-t border-gray-100 p-4 sm:grid-cols-[1fr_1fr_auto] dark:border-white/10"
                    onSubmit={(event) => {
                        event.preventDefault();
                        void submit();
                    }}
                >
                    <input
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        placeholder="Name for easy search"
                        className="rounded-xl border border-gray-200 bg-transparent px-3 py-2 text-sm dark:border-white/10"
                    />
                    <input
                        value={url}
                        onChange={(event) => setUrl(event.target.value)}
                        placeholder="Paste an https://… URL or upload a file"
                        className="rounded-xl border border-gray-200 bg-transparent px-3 py-2 text-sm dark:border-white/10"
                    />
                    <div className="flex gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold dark:border-white/10">
                            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                            Upload image
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif"
                                className="hidden"
                                onChange={(event) => {
                                    const file = event.target.files?.[0];
                                    event.target.value = "";
                                    if (file) void submit(file);
                                }}
                            />
                        </label>
                        <button type="submit" disabled={busy} className="rounded-xl bg-pgreen px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                            Add to library
                        </button>
                    </div>
                    {kind === "logo" && (
                        <label className="flex items-center gap-2 text-sm text-gray-600 sm:col-span-3 dark:text-slate-300">
                            <input type="checkbox" checked={hideWordmark} onChange={(event) => setHideWordmark(event.target.checked)} />
                            New logo already includes text; hide “{brandName}” when selected
                        </label>
                    )}
                </form>
            </div>
        </div>,
        document.body,
    );
}
