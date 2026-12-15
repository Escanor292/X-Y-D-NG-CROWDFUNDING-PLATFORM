"use client";

import { useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, RotateCcw, Save, Trash2, ChevronUp, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import {
    DEFAULT_BRAND_CONFIG,
    DEFAULT_BRAND_NAME,
    LAC_HONG_LOGO_PATH,
    MAX_HERO_IMAGES,
    isSafeAssetUrl,
    mergeHeroSlides,
    type BrandConfig,
    type HeroImage,
    type HeroMode,
    type HeroSlide,
} from "@/lib/brand-shared";
import { HeroVisualCard } from "@/components/shared/HeroVisualCard";
import { SiteLogo } from "@/components/layout/SiteLogo";
import { AssetLibraryDialog } from "@/components/admin/design-system/AssetLibraryDialog";
import type { BrandAsset, LibraryKind } from "@/lib/brand-library";

const MODES: { id: HeroMode; title: string; detail: string }[] = [
    {
        id: "current",
        title: "As it is now",
        detail: "Seed of hope or Lạc Hồng, with the line on the card and the support badge.",
    },
    {
        id: "rotate",
        title: "Rotates over time",
        detail: "Images cycle on the card and pause when you hover.",
    },
    {
        id: "pointer",
        title: "Follow the cursor",
        detail: "Drag sideways on the card to flip through campaign photos.",
    },
];

async function uploadImage(file: File): Promise<string> {
    const valid = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
    if (!valid.includes(file.type)) throw new Error("Only JPG, PNG, WEBP, and GIF are accepted.");
    if (file.size > 5 * 1024 * 1024) throw new Error("Images up to 5MB.");
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Image upload failed.");
    const url = String(data.secure_url || data.url || "");
    if (!isSafeAssetUrl(url)) throw new Error("The server returned a path that cannot be used.");
    return url;
}

function AssetField({
    label,
    hint,
    value,
    onChange,
    preview,
    onKeep,
    onApply,
    onOpenLibrary,
}: {
    label: string;
    hint: string;
    value: string | null;
    onChange: (url: string | null) => void;
    preview: ReactNode;
    onKeep?: (url: string) => Promise<void>;
    /** Save and publish right away — the logo and the web avatar have nothing else to review. */
    onApply?: (url: string) => Promise<void>;
    onOpenLibrary?: () => void;
}) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [urlDraft, setUrlDraft] = useState("");
    const [uploading, setUploading] = useState(false);

    const pick = async (file: File | undefined) => {
        if (!file) return;
        setUploading(true);
        try {
            const url = await uploadImage(file);
            await onKeep?.(url);
            onChange(url);
            if (onApply) {
                await onApply(url);
                toast.success("Image uploaded and applied.");
            } else {
                toast.success("Image uploaded.");
            }
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Image upload failed.");
        } finally {
            setUploading(false);
            if (inputRef.current) inputRef.current.value = "";
        }
    };

    return (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-slate-900">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h2 className="font-display text-lg font-bold text-dblue dark:text-white">{label}</h2>
                    <p className="mt-1 max-w-xl text-sm text-gray-500 dark:text-slate-400">{hint}</p>
                </div>
                <div className="flex min-h-12 items-center">{preview}</div>
            </div>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(event) => pick(event.target.files?.[0])}
                />
                <button
                    type="button"
                    disabled={uploading}
                    onClick={() => inputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                >
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                    Upload image
                </button>
                <input
                    value={urlDraft}
                    onChange={(event) => setUrlDraft(event.target.value)}
                    placeholder="Or paste a URL https://…"
                    className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-transparent px-3 py-2 text-sm dark:border-white/10"
                />
                <button
                    type="button"
                    onClick={() => {
                        const next = urlDraft.trim();
                        if (!isSafeAssetUrl(next)) {
                            toast.error("Only http(s) URLs or paths starting with / are accepted.");
                            return;
                        }
                        onChange(next);
                        setUrlDraft("");
                        void (async () => {
                            await onKeep?.(next);
                            if (onApply) await onApply(next);
                        })();
                    }}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-slate-900"
                >
                    Use URL
                </button>
                {onOpenLibrary && (
                    <button
                        type="button"
                        onClick={onOpenLibrary}
                        className="rounded-xl border border-pgreen/40 px-4 py-2 text-sm font-semibold text-pgreen"
                    >
                        Open library
                    </button>
                )}
                {value && (
                    <button
                        type="button"
                        onClick={() => onChange(null)}
                        className="rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                        Remove
                    </button>
                )}
            </div>
        </section>
    );
}

export function BrandManagerShell({
    initialActive,
    initialLibrary,
    campaignSlides,
}: {
    initialActive: BrandConfig;
    initialLibrary: BrandAsset[];
    campaignSlides: HeroSlide[];
}) {
    const router = useRouter();
    const heroInputRef = useRef<HTMLInputElement>(null);
    const [saved, setSaved] = useState<BrandConfig>(initialActive);
    const [draft, setDraft] = useState<BrandConfig>(initialActive);
    const [busy, setBusy] = useState<"save" | "reset" | "upload" | null>(null);
    const [urlDraft, setUrlDraft] = useState("");
    const [titleDraft, setTitleDraft] = useState("");
    const [library, setLibrary] = useState<BrandAsset[]>(initialLibrary);
    const [libraryKind, setLibraryKind] = useState<LibraryKind>("logo");
    const [libraryOpen, setLibraryOpen] = useState(false);

    const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
    const previewSlides = mergeHeroSlides(
        draft.heroImages.map((image) => ({ url: image.url, title: image.title || "Uploaded image" })),
        draft.useCampaignImages ? campaignSlides.slice(0, draft.campaignLimit) : [],
    );

    const patch = (partial: Partial<BrandConfig>) => setDraft((current) => ({ ...current, ...partial }));

    const addImage = (image: HeroImage) => {
        setDraft((current) => {
            if (current.heroImages.length >= MAX_HERO_IMAGES) {
                toast.error(`Up to ${MAX_HERO_IMAGES} uploaded images.`);
                return current;
            }
            if (current.heroImages.some((item) => item.url === image.url)) {
                toast.error("This image is already in the list.");
                return current;
            }
            return { ...current, heroImages: [...current.heroImages, image] };
        });
    };

    const moveImage = (index: number, direction: -1 | 1) => {
        setDraft((current) => {
            const next = index + direction;
            if (next < 0 || next >= current.heroImages.length) return current;
            const images = [...current.heroImages];
            const [item] = images.splice(index, 1);
            images.splice(next, 0, item);
            return { ...current, heroImages: images };
        });
    };

    const saveBrand = async (next: BrandConfig) => {
        const res = await fetch("/api/admin/brand", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ config: next }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Could not save.");
        setSaved(data.active);
        setDraft(data.active);
        router.refresh();
    };

    const persist = async (action: "save" | "reset") => {
        if (action === "reset" && !window.confirm("Reset the logo, favicon, and illustration card to the default?")) return;
        setBusy(action);
        try {
            if (action === "reset") {
                const res = await fetch("/api/admin/brand", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "reset" }),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || "Could not save.");
                setSaved(data.active);
                setDraft(data.active);
                router.refresh();
            } else {
                await saveBrand(draft);
            }
            toast.success(action === "reset" ? "Reset to default." : "Applied across the marketplace.");
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not save.");
        } finally {
            setBusy(null);
        }
    };

    const saveLibrary = async (body: Record<string, unknown>, quietDuplicate = false) => {
        const res = await fetch("/api/admin/brand/library", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            const message = String(data.error || "Could not save the library.");
            if (quietDuplicate && message.includes("already exists")) return;
            throw new Error(message);
        }
        setLibrary(data.items);
    };

    const keepAsset = async (kind: LibraryKind, url: string, title: string, hideWordmark = false) => {
        try {
            await saveLibrary({ action: "add", kind, url, title, hideWordmark }, true);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not add to the library.");
        }
    };

    const openLibrary = (kind: LibraryKind) => {
        setLibraryKind(kind);
        setLibraryOpen(true);
        const pending: { kind: LibraryKind; url: string; title: string; hideWordmark?: boolean }[] = [];
        if (draft.logoUrl && !library.some((item) => item.kind === "logo" && item.url === draft.logoUrl)) {
            pending.push({ kind: "logo", url: draft.logoUrl, title: "Current logo", hideWordmark: draft.hideWordmark });
        }
        if (draft.iconUrl && !library.some((item) => item.kind === "icon" && item.url === draft.iconUrl)) {
            pending.push({ kind: "icon", url: draft.iconUrl, title: "Current profile photo" });
        }
        for (const image of draft.heroImages) {
            if (!library.some((item) => item.kind === "hero" && item.url === image.url)) {
                pending.push({ kind: "hero", url: image.url, title: image.title || "Card image" });
            }
        }
        void (async () => {
            for (const item of pending) await keepAsset(item.kind, item.url, item.title, item.hideWordmark);
        })();
    };

    const using = (kind: LibraryKind, url: string | null) =>
        library.find((item) => item.kind === kind && (item.url || null) === (url || null))?.title
        || (url ? "Image outside the library" : "Seed of hope");

    const activeBrandName = draft.brandName.trim() || DEFAULT_BRAND_NAME;

    return (
        <div className="space-y-5">
            <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-slate-900">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h2 className="font-display text-lg font-bold text-dblue dark:text-white">Brand name</h2>
                        <p className="mt-1 max-w-xl text-sm text-gray-500 dark:text-slate-400">
                            Displayed across the navigation bar, footer, page titles/metadata, emails, and receipts/certificates. Leave blank to fall back to “{DEFAULT_BRAND_NAME}”.
                        </p>
                    </div>
                </div>
                <div className="mt-4">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200">
                        Platform display name
                        <input
                            type="text"
                            maxLength={60}
                            value={draft.brandName}
                            placeholder={DEFAULT_BRAND_NAME}
                            onChange={(event) => patch({ brandName: event.target.value })}
                            className="mt-1.5 w-full rounded-xl border border-gray-200 bg-transparent px-3 py-2 text-sm font-normal text-gray-900 dark:border-white/10 dark:text-white"
                        />
                    </label>
                </div>
            </section>

            <AssetField
                label="Logo"
                hint="Shown in the navigation bar and the footer. Lạc Hồng already includes lettering, so the fund name is hidden. Seed of hope is the leaf and the fund name, as before."
                value={draft.logoUrl}
                onChange={(logoUrl) => patch({ logoUrl, hideWordmark: logoUrl ? (logoUrl === LAC_HONG_LOGO_PATH ? true : draft.hideWordmark) : false })}
                onKeep={(url) => keepAsset("logo", url, "New logo", url === LAC_HONG_LOGO_PATH || draft.hideWordmark)}
                onApply={(url) => saveBrand({ ...draft, logoUrl: url, hideWordmark: url === LAC_HONG_LOGO_PATH ? true : draft.hideWordmark })}
                onOpenLibrary={() => openLibrary("logo")}
                preview={<SiteLogo url={draft.logoUrl} hideWordmark={draft.hideWordmark} />}
            />
            <p className="-mt-3 px-1 text-sm text-gray-600 dark:text-slate-300">
                Selected: <span className="font-semibold text-gray-900 dark:text-white">{using("logo", draft.logoUrl)}</span>
            </p>
            <label className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-slate-100">
                <input
                    type="checkbox"
                    checked={draft.hideWordmark}
                    onChange={(event) => {
                        const checked = event.target.checked;
                        patch({ hideWordmark: checked });
                        if (draft.logoUrl) {
                            void saveBrand({ ...draft, hideWordmark: checked });
                        }
                    }}
                />
                The logo already includes lettering, so hide “{activeBrandName}”
            </label>

            <AssetField
                label="Web avatar"
                hint="Icon on the browser tab, bookmarks, and home screen when the web app is installed. Use a square PNG or WEBP, at least 180px per side. Browsers often cache the old icon — reload the page after you change it."
                value={draft.iconUrl}
                onChange={(iconUrl) => patch({ iconUrl })}
                onKeep={(url) => keepAsset("icon", url, "New profile photo")}
                onApply={(url) => saveBrand({ ...draft, iconUrl: url })}
                onOpenLibrary={() => openLibrary("icon")}
                preview={
                    <img
                        src={draft.iconUrl || "/brand/default-icon.svg"}
                        alt=""
                        className="h-10 w-10 rounded-lg border border-gray-200 object-cover dark:border-white/10"
                    />
                }
            />
            <p className="-mt-3 px-1 text-sm text-gray-600 dark:text-slate-300">
                Selected: <span className="font-semibold text-gray-900 dark:text-white">{using("icon", draft.iconUrl)}</span>
            </p>

            <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-slate-900">
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
                    <div>
                        <h2 className="font-display text-lg font-bold text-dblue dark:text-white">Sample card image</h2>
                        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                            The card on the right of the home page. You can mix uploaded images with cover photos from live campaigns.
                        </p>

                        <div className="mt-4 grid gap-2">
                            {MODES.map((item) => (
                                <label
                                    key={item.id}
                                    className={`cursor-pointer rounded-xl border px-4 py-3 ${draft.heroMode === item.id
                                            ? "border-primary bg-primary/5"
                                            : "border-gray-200 dark:border-white/10"
                                        }`}
                                >
                                    <span className="flex items-start gap-3">
                                        <input
                                            type="radio"
                                            name="hero-mode"
                                            className="mt-1"
                                            checked={draft.heroMode === item.id}
                                            onChange={() => patch({ heroMode: item.id })}
                                        />
                                        <span>
                                            <span className="block text-sm font-bold text-gray-900 dark:text-white">{item.title}</span>
                                            <span className="mt-0.5 block text-xs text-gray-500 dark:text-slate-400">{item.detail}</span>
                                        </span>
                                    </span>
                                </label>
                            ))}
                        </div>

                        {draft.heroMode === "current" && (
                            <div className="mt-4 grid grid-cols-2 gap-2">
                                {([
                                    ["leaf", "Seed of hope"],
                                    ["crane", "Lạc Hồng"],
                                ] as const).map(([id, label]) => (
                                    <button
                                        key={id}
                                        type="button"
                                        onClick={() => patch({ heroMark: id })}
                                        className={`rounded-xl border px-3 py-2 text-left text-sm font-semibold ${draft.heroMark === id
                                                ? "border-pgreen bg-pgreen/10 text-dblue"
                                                : "border-gray-200 dark:border-white/10"
                                            }`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                        )}
                        {draft.heroMode === "rotate" && (
                            <label className="mt-4 block text-sm font-semibold text-gray-700 dark:text-slate-200">
                                Change image after {draft.heroIntervalSec} seconds
                                <input
                                    type="range"
                                    min={2}
                                    max={30}
                                    value={draft.heroIntervalSec}
                                    onChange={(event) => patch({ heroIntervalSec: Number(event.target.value) })}
                                    className="mt-2 w-full"
                                />
                            </label>
                        )}

                        <label className="mt-4 flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-slate-100">
                            <input
                                type="checkbox"
                                checked={draft.useCampaignImages}
                                onChange={(event) => patch({ useCampaignImages: event.target.checked })}
                            />
                            Use cover photos from live campaigns
                        </label>
                        {draft.useCampaignImages && (
                            <label className="mt-2 block text-sm text-gray-600 dark:text-slate-300">
                                Number of campaigns, featured campaigns first
                                <input
                                    type="number"
                                    min={1}
                                    max={12}
                                    value={draft.campaignLimit}
                                    onChange={(event) => patch({
                                        campaignLimit: Math.min(12, Math.max(1, Math.round(Number(event.target.value) || 1))),
                                    })}
                                    className="ml-2 w-16 rounded-lg border border-gray-200 bg-transparent px-2 py-1 dark:border-white/10"
                                />
                            </label>
                        )}
                        {draft.useCampaignImages && campaignSlides.length === 0 && (
                            <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                                No live campaign has a cover photo yet.
                            </p>
                        )}

                        <div className="mt-5 flex items-center justify-between gap-3">
                            <p className="text-sm font-semibold text-gray-800 dark:text-slate-100">Image currently on the card</p>
                            <button
                                type="button"
                                onClick={() => openLibrary("hero")}
                                className="rounded-xl border border-pgreen/40 px-3 py-1.5 text-sm font-semibold text-pgreen"
                            >
                                Open library
                            </button>
                        </div>
                        <div className="mt-2 space-y-2">
                            {draft.heroImages.map((image, index) => (
                                <div key={`${image.url}-${index}`} className="flex items-center gap-2 rounded-xl border border-gray-100 p-2 dark:border-white/10">
                                    <img src={image.url} alt="" className="h-12 w-12 rounded-lg object-cover" />
                                    <input
                                        value={image.title}
                                        onChange={(event) => {
                                            const title = event.target.value.slice(0, 80);
                                            setDraft((current) => ({
                                                ...current,
                                                heroImages: current.heroImages.map((item, itemIndex) =>
                                                    itemIndex === index ? { ...item, title } : item,
                                                ),
                                            }));
                                        }}
                                        placeholder="Caption, optional"
                                        className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                                    />
                                    <button type="button" aria-label="Move up" onClick={() => moveImage(index, -1)} className="p-1 text-gray-500">
                                        <ChevronUp className="h-4 w-4" />
                                    </button>
                                    <button type="button" aria-label="Move down" onClick={() => moveImage(index, 1)} className="p-1 text-gray-500">
                                        <ChevronDown className="h-4 w-4" />
                                    </button>
                                    <button
                                        type="button"
                                        aria-label="Delete image"
                                        onClick={() => setDraft((current) => ({
                                            ...current,
                                            heroImages: current.heroImages.filter((_, itemIndex) => itemIndex !== index),
                                        }))}
                                        className="p-1 text-red-600"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            ))}
                        </div>

                        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                            <input
                                ref={heroInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif"
                                className="hidden"
                                onChange={async (event) => {
                                    const file = event.target.files?.[0];
                                    if (!file) return;
                                    setBusy("upload");
                                    try {
                                        const caption = titleDraft.trim().slice(0, 80);
                                        const url = await uploadImage(file);
                                        addImage({ url, title: caption });
                                        setTitleDraft("");
                                        void keepAsset("hero", url, caption || "Card image");
                                    } catch (error) {
                                        toast.error(error instanceof Error ? error.message : "Image upload failed.");
                                    } finally {
                                        setBusy(null);
                                        if (heroInputRef.current) heroInputRef.current.value = "";
                                    }
                                }}
                            />
                            <input
                                value={titleDraft}
                                onChange={(event) => setTitleDraft(event.target.value)}
                                placeholder="New image caption"
                                className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-transparent px-3 py-2 text-sm dark:border-white/10"
                            />
                            <button
                                type="button"
                                disabled={busy === "upload"}
                                onClick={() => heroInputRef.current?.click()}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold dark:border-white/10"
                            >
                                {busy === "upload" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                                Upload image
                            </button>
                        </div>
                        <div className="mt-2 flex gap-2">
                            <input
                                value={urlDraft}
                                onChange={(event) => setUrlDraft(event.target.value)}
                                placeholder="Existing image URL"
                                className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-transparent px-3 py-2 text-sm dark:border-white/10"
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    const url = urlDraft.trim();
                                    if (!isSafeAssetUrl(url)) {
                                        toast.error("Invalid image URL.");
                                        return;
                                    }
                                    addImage({ url, title: titleDraft.trim().slice(0, 80) });
                                    void keepAsset("hero", url, titleDraft.trim() || "Card image");
                                    setUrlDraft("");
                                    setTitleDraft("");
                                }}
                                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-slate-900"
                            >
                                Add
                            </button>
                        </div>
                        {draft.heroMode !== "current" && previewSlides.length === 0 && (
                            <p className="mt-3 text-xs text-amber-700 dark:text-amber-300">
                                No images yet. The home page still shows the leaf until you upload one or a campaign image is available.
                            </p>
                        )}
                    </div>

                    <div>
                        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">Early access</p>
                        <div className="relative mx-auto h-80 w-full max-w-xs">
                            <HeroVisualCard
                                mode={draft.heroMode}
                                heroMark={draft.heroMark}
                                intervalSec={draft.heroIntervalSec}
                                slides={previewSlides}
                                seedTitle="Sow a seed of hope"
                                seedSub="Connected by care"
                                helpingLabel="Helping people fund projects"
                                recentSupport="Just supported"
                                recentAmount="+2.5 million"
                            />
                        </div>
                    </div>
                </div>
            </section>

            <div className="flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    disabled={!dirty || busy !== null}
                    onClick={() => persist("save")}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                >
                    {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Apply
                </button>
                <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => persist("reset")}
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:border-white/10 dark:text-slate-200"
                >
                    {busy === "reset" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
                    Reset to default
                </button>
                {dirty && <span className="text-sm text-amber-700 dark:text-amber-300">Not applied</span>}
                {!dirty && JSON.stringify(saved) === JSON.stringify(DEFAULT_BRAND_CONFIG) && (
                    <span className="text-sm text-gray-400">Using the default</span>
                )}
            </div>

            <AssetLibraryDialog
                open={libraryOpen}
                kind={libraryKind}
                items={library}
                selectedUrl={libraryKind === "icon" ? draft.iconUrl : draft.logoUrl}
                usedHeroUrls={draft.heroImages.map((image) => image.url)}
                brandName={activeBrandName}
                busy={busy === "upload"}
                onKind={setLibraryKind}
                onClose={() => setLibraryOpen(false)}
                onSelect={(asset) => {
                    if (asset.kind === "logo") {
                        patch({ logoUrl: asset.url, hideWordmark: asset.hideWordmark });
                        setLibraryOpen(false);
                        return;
                    }
                    if (asset.kind === "icon") {
                        patch({ iconUrl: asset.url });
                        setLibraryOpen(false);
                        return;
                    }
                    if (!asset.url) return;
                    // If image already exists, update its title; otherwise add it
                    if (draft.heroImages.some((image) => image.url === asset.url)) {
                        setDraft((current) => ({
                            ...current,
                            heroImages: current.heroImages.map((image) =>
                                image.url === asset.url ? { ...image, title: asset.title === "Untitled" ? "" : asset.title } : image,
                            ),
                        }));
                    } else {
                        addImage({ url: asset.url, title: asset.title === "Untitled" ? "" : asset.title });
                    }
                }}
                onAdd={async ({ url, title, file, hideWordmark }) => {
                    setBusy("upload");
                    try {
                        const finalUrl = file ? await uploadImage(file) : url;
                        if (!finalUrl) throw new Error("Upload an image or paste a URL.");
                        const name = title || file?.name.replace(/\.[^.]+$/, "") || "New image";
                        await saveLibrary({ action: "add", kind: libraryKind, url: finalUrl, title: name, hideWordmark });
                        toast.success("Added to the library.");
                    } catch (error) {
                        toast.error(error instanceof Error ? error.message : "Could not add.");
                        throw error;
                    } finally {
                        setBusy(null);
                    }
                }}
                onRename={async (id, title) => {
                    const asset = library.find((item) => item.id === id);
                    try {
                        await saveLibrary({ action: "rename", id, title });
                        if (asset?.kind === "hero" && asset.url) {
                            setDraft((current) => ({
                                ...current,
                                heroImages: current.heroImages.map((image) =>
                                    image.url === asset.url ? { ...image, title } : image,
                                ),
                            }));
                        }
                    } catch (error) {
                        toast.error(error instanceof Error ? error.message : "Could not rename.");
                    }
                }}
                onWordmark={async (id, hideWordmark) => {
                    const asset = library.find((item) => item.id === id);
                    try {
                        await saveLibrary({ action: "wordmark", id, hideWordmark });
                        if (asset?.url && asset.url === draft.logoUrl) patch({ hideWordmark });
                    } catch (error) {
                        toast.error(error instanceof Error ? error.message : "Could not save.");
                    }
                }}
                onDelete={async (asset) => {
                    if (!window.confirm(`Remove “${asset.title}” from the library?`)) return;
                    try {
                        await saveLibrary({ action: "delete", id: asset.id });
                        if (asset.kind === "logo" && draft.logoUrl === asset.url) patch({ logoUrl: null, hideWordmark: false });
                        if (asset.kind === "icon" && draft.iconUrl === asset.url) patch({ iconUrl: null });
                        if (asset.kind === "hero" && asset.url) {
                            setDraft((current) => ({
                                ...current,
                                heroImages: current.heroImages.filter((image) => image.url !== asset.url),
                            }));
                        }
                        toast.success("Removed from the library.");
                    } catch (error) {
                        toast.error(error instanceof Error ? error.message : "Could not delete.");
                    }
                }}
            />
        </div>
    );
}
