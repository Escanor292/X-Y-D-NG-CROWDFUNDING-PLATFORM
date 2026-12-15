"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
    X,
    Package,
    CopyPlus,
    Plus,
    Calendar,
    Eye,
    EyeOff,
    Check,
    Loader2,
    Gift,
    Tag,
    Layers,
    Upload,
    Video,
    Percent,
    Boxes,
    Image as ImageIcon,
    Play,
} from "lucide-react";
import { formatVND } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { CurrencyInput } from "@/components/shared/CurrencyInput";
import { DateInput } from "@/components/shared/DateInput";
import { SharePreview } from "@/components/shared/SharePreview";

type Step = "choose" | "fromCampaign" | "createNew";

interface Reward {
    id: string;
    title: string;
    description: string | null;
    minAmount: number;
    maxQuantity: number | null;
    deliveryDate: Date | null;
    isActive: boolean;
    createdAt: Date;
    _count: { pledges: number };
}

interface CampaignData {
    id: string;
    slug: string;
    title: string;
    type: string;
    status: string;
    rewards: Reward[];
}

interface AddProductModalProps {
    isOpen: boolean;
    onClose: () => void;
}

/**
 * "Add product" modal — lets a creator:
 * 1. Pick an existing product (reward) from their campaigns to show on their profile
 * 2. Create a new product with a price, like an online store
 */
export function AddProductModal({ isOpen, onClose }: AddProductModalProps) {
    const router = useRouter();
    const [step, setStep] = useState<Step>("choose");
    const [campaigns, setCampaigns] = useState<CampaignData[]>([]);
    const [loadingCampaigns, setLoadingCampaigns] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // New-product form (online-store style)
    const [newForm, setNewForm] = useState({
        campaignId: "",
        projectId: "",
        projects: [] as any[],
        projectsLoaded: false,
        title: "",
        brand: "",
        category: "",
        description: "",
        minAmount: "",
        maxAmount: "",
        stock: "",
        productImages: [] as string[],
        productVideo: "",
        maxQuantity: "",
        deliveryDate: "",
        isPreorder: false,
        onlineDepositPercent: 30,
        codDepositPercent: 50,
        isActive: true,
    });
    const [uploadingMedia, setUploadingMedia] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        setStep("choose");
        setCampaigns([]);
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen || step !== "fromCampaign") return;
        let cancelled = false;
        setLoadingCampaigns(true);
        fetch("/api/rewards/my")
            .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Could not load the campaign"))))
            .then((data) => {
                if (!cancelled) setCampaigns(data.campaigns || []);
            })
            .catch(() => {
                if (!cancelled) toast.error("Error loading campaign list");
            })
            .finally(() => {
                if (!cancelled) setLoadingCampaigns(false);
            });
        return () => {
            cancelled = true;
        };
    }, [isOpen, step]);

    const close = () => {
        onClose();
    };

    // --- Pick an existing reward from a campaign ---
    const handlePickReward = async (campaign: CampaignData, reward: Reward) => {
        setSubmitting(true);
        try {
            const res = await fetch(`/api/rewards/${reward.id}/toggle`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ isActive: true }),
            });
            if (!res.ok) throw new Error("Could not add the product");
            toast.success(`Added "${reward.title}" to your products`);
            close();
            // After adding, reload so the Products tab picks up the new count
            window.location.reload();
        } catch (e: any) {
            toast.error(e.message || "Error adding product");
        } finally {
            setSubmitting(false);
        }
    };

    // --- Create a new product ---
    const handleCreateNew = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newForm.title || !newForm.minAmount) {
            toast.error("Please enter the product name and price");
            return;
        }
        if (newForm.isPreorder && !newForm.deliveryDate) {
            toast.error("Please choose an expected delivery date for the pre-order product");
            return;
        }

        setSubmitting(true);
        try {
            const res = await fetch("/api/rewards", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                    campaignId: newForm.campaignId,
                    projectId: newForm.projectId || null,
                    title: newForm.title,
                    description: newForm.description || null,
                    minAmount: parseFloat(newForm.minAmount),
                    maxAmount: newForm.maxAmount ? parseFloat(newForm.maxAmount) : null,
                    stock: newForm.stock ? parseInt(newForm.stock) : null,
                    productImages: newForm.productImages,
                    productVideo: newForm.productVideo || null,
                    maxQuantity: newForm.maxQuantity ? parseInt(newForm.maxQuantity) : null,
                    deliveryDate: newForm.isPreorder && newForm.deliveryDate ? new Date(newForm.deliveryDate) : null,
                    isPreorder: newForm.isPreorder,
                    onlineDepositPercent: Number(newForm.onlineDepositPercent),
                    codDepositPercent: Number(newForm.codDepositPercent),
                    isActive: true,
                }),
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.error || "Could not create the product");
            }
            toast.success("Product created!");
            close();
            window.location.reload();
        } catch (e: any) {
            toast.error(e.message || "Error creating product");
        } finally {
            setSubmitting(false);
        }
    };

    // --- Upload media (image / video) via /api/upload ---
    const uploadFile = async (file: File): Promise<{ url: string; isVideo: boolean }> => {
        const isVideo = file.type.startsWith("video/");
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed");
        const url = data.secure_url || data.url;
        if (!url) throw new Error("Did not receive an image/video URL");
        return { url, isVideo };
    };

    const handleMediaUpload = async (files: FileList | null) => {
        if (!files || files.length === 0) return;
        const arr = Array.from(files);
        for (const file of arr) {
            const okImage = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"].includes(file.type);
            const okVideo = ["video/mp4", "video/webm", "video/quicktime"].includes(file.type);
            if (!okImage && !okVideo) {
                toast.error(`File "${file.name}" is not supported (JPG, PNG, WEBP, MP4, or WEBM only)`);
                continue;
            }
            if (file.size > 30 * 1024 * 1024) {
                toast.error(`File "${file.name}" is over 30MB`);
                continue;
            }
            if (!file.type.startsWith("video/") && newForm.productImages.length >= 8) {
                toast.error("Up to 8 product photos");
                break;
            }
            if (file.type.startsWith("video/") && newForm.productVideo) {
                toast.error("A product supports only 1 video");
                continue;
            }
            setUploadingMedia(true);
            try {
                const { url, isVideo } = await uploadFile(file);
                if (isVideo) {
                    setNewForm((f) => ({ ...f, productVideo: url }));
                    toast.success("Video uploaded");
                } else {
                    setNewForm((f) => ({ ...f, productImages: [...f.productImages, url] }));
                    toast.success("Image uploaded");
                }
            } catch (e: any) {
                toast.error(e.message || "Upload failed");
            } finally {
                setUploadingMedia(false);
            }
        }
    };

    const openNew = async () => {
        // Load the campaign list if it is missing, then auto-select
            try {
            if (campaigns.length === 0) {
                const res = await fetch("/api/rewards/my");
                const data = await res.json();
                if (res.ok && Array.isArray(data.campaigns)) {
                    setCampaigns(data.campaigns);
                    if (data.campaigns.length > 0) {
                        setNewForm((f) => ({ ...f, campaignId: data.campaigns[0].id }));
                    }
                    setNewForm((f) => ({
                        ...f,
                        projects: Array.isArray(data.projects) ? data.projects : [],
                        projectsLoaded: true,
                    }));
                }
            } else if (campaigns.length === 1) {
                setNewForm((f) => ({ ...f, campaignId: campaigns[0].id }));
            } else {
                setNewForm((f) => ({ ...f, campaignId: f.campaignId || (campaigns.length > 0 ? campaigns[0].id : "") }));
            }
        } catch {
            // do not block the flow; validate on submit
        }
        setStep("createNew");
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={close} />

            {/* Modal */}
            <div className="relative bg-white rounded-4xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between px-8 pt-6 pb-4 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center">
                            <Package className="text-emerald-600" size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-gray-900">Add product</h2>
                            <p className="text-gray-500 text-xs font-medium">
                                {step === "choose"
                                    ? "Choose how to add a product"
                                    : step === "fromCampaign"
                                    ? "Choose an existing product from the campaign"
                                    : "Create new product"}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={close}
                        className="w-10 h-10 rounded-xl bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition"
                        aria-label="Close"
                    >
                        <X size={18} className="text-gray-600" />
                    </button>
                </div>

                {/* Body */}
                <div className="overflow-y-auto flex-1 px-8 py-5">
                    {step === "choose" && (
                        <div className="space-y-4">
                            <button
                                onClick={openNew}
                                className="w-full flex items-center gap-4 p-5 bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-2xl hover:shadow-md hover:border-emerald-400 transition text-left"
                            >
                                <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center shrink-0">
                                    <Plus className="text-white" size={24} />
                                </div>
                                <div className="flex-1">
                                    <div className="font-black text-gray-900">Create new product</div>
                                    <div className="text-xs text-gray-500 mt-1">
                                        Name it, describe it, set a price, and limit the quantity, like an online store
                                    </div>
                                </div>
                            </button>
                            <button
                                onClick={() => {
                                    setCampaigns([]);
                                    setStep("fromCampaign");
                                }}
                                className="w-full flex items-center gap-4 p-5 bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-2xl hover:shadow-md hover:border-blue-400 transition text-left"
                            >
                                <div className="w-12 h-12 bg-blue-500 rounded-2xl flex items-center justify-center shrink-0">
                                    <CopyPlus className="text-white" size={24} />
                                </div>
                                <div className="flex-1">
                                    <div className="font-black text-gray-900">Choose from campaign</div>
                                    <div className="text-xs text-gray-500 mt-1">
                                        Use a product or reward you already have in your campaigns
                                    </div>
                                </div>
                            </button>
                        </div>
                    )}

                    {step === "fromCampaign" && (
                        <div className="space-y-5">
                            {loadingCampaigns ? (
                                <div className="flex flex-col items-center gap-3 py-10">
                                    <Loader2 className="text-gray-400 animate-spin" size={28} />
                                    <p className="text-sm text-gray-500 font-medium">Loading campaign...</p>
                                </div>
                            ) : campaigns.length === 0 ? (
                                <div className="text-center py-8">
                                    <Package size={48} className="text-gray-300 mx-auto mb-4" />
                                    <p className="text-gray-600 font-medium mb-2">No campaigns yet.</p>
                                    <p className="text-gray-400 text-sm mb-5">
                                        Create a campaign first so you can add a product.
                                    </p>
                                    <button
                                        onClick={() => router.push("/campaigns/create")}
                                        className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-full text-sm font-bold transition"
                                    >
                                        Create campaign
                                    </button>
                                </div>
                            ) : (
                                campaigns.map((c) => {
                                    const activeRewards = c.rewards.filter((r) => r.isActive);
                                    return (
                                        <div key={c.id} className="border border-gray-200 rounded-2xl overflow-hidden">
                                            <div className="px-4 py-3 bg-gray-50 flex items-center justify-between gap-2">
                                                <div className="min-w-0">
                                                    <div className="font-bold text-sm text-gray-900 truncate">{c.title}</div>
                                                    <div className="text-[0.6875rem] text-gray-400 font-medium uppercase">
                                                        {c.type === "REWARD" ? "Reward campaign" : "Donation campaign"}
                                                        {" • "}{{
                                                            DRAFT: "Draft",
                                                            PENDING_REVIEW: "Pending review",
                                                            ACTIVE: "Live",
                                                            PAUSED: "Pause",
                                                            SUCCESS: "Success",
                                                            COMPLETED: "Complete",
                                                            FAILED: "Failed",
                                                            CANCELED: "Canceled",
                                                        }[c.status] || "Other"}
                                                    </div>
                                                </div>
                                                <span className="text-[0.6875rem] font-black text-gray-500 shrink-0">
                                                    {activeRewards.length} products
                                                </span>
                                            </div>
                                            <div className="p-3 space-y-2">
                                                {activeRewards.length === 0 ? (
                                                    <p className="text-xs text-gray-400 px-2 py-1">
                                                        No products in this campaign yet.
                                                    </p>
                                                ) : (
                                                    activeRewards.map((r) => (
                                                        <button
                                                            key={r.id}
                                                            disabled={submitting}
                                                            onClick={() => handlePickReward(c, r)}
                                                            className="w-full flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-xl hover:border-emerald-400 hover:bg-emerald-50 transition text-left disabled:opacity-50"
                                                        >
                                                            <Gift size={18} className="text-emerald-600 shrink-0" />
                                                            <div className="flex-1 min-w-0">
                                                                <div className="text-sm font-bold text-gray-900 truncate">
                                                                    {r.title}
                                                                </div>
                                                                {r.description && (
                                                                    <div className="text-xs text-gray-500 line-clamp-1">
                                                                        {r.description}
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div className="text-right shrink-0">
                                                                <div className="text-sm font-black text-emerald-600">
                                                                    {formatVND(r.minAmount)}
                                                                </div>
                                                            </div>
                                                        </button>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    )}

                    {step === "createNew" && (
                        <form onSubmit={handleCreateNew} className="space-y-5">
                            {/* Linked project (it can belong to none) */}
                            <div>
                                <label className="block text-sm font-bold text-gray-900 mb-2">
                                    Linked project
                                </label>
                                <select
                                    value={newForm.projectId}
                                    onChange={(e) =>
                                        setNewForm((f) => ({ ...f, projectId: e.target.value }))
                                    }
                                    className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition bg-white"
                                >
                                    <option value="">-- Not part of any project --</option>
                                    {newForm.projects.map((p: any) => (
                                        <option key={p.id} value={p.id}>
                                            {p.title}
                                        </option>
                                    ))}
                                </select>
                                <p className="text-xs text-gray-500 mt-1">
                                    Choose a project so the product shows up there, or leave this blank if it does not belong to a project.
                                </p>
                            </div>

                            {/* ---- Images & video ---- */}
                            <div>
                                <label className="block text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                                    <ImageIcon size={16} className="text-emerald-600" />
                                    Product images & video
                                </label>
                                <div
                                    className={cn(
                                        "border-2 border-dashed rounded-2xl p-6 transition-all cursor-pointer",
                                        uploadingMedia
                                            ? "border-gray-200 bg-gray-50"
                                            : "border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50/30"
                                    )}
                                    onClick={() =>
                                        !uploadingMedia &&
                                        document
                                            .getElementById("product-media-input")
                                            ?.click()
                                    }
                                >
                                    <input
                                        id="product-media-input"
                                        type="file"
                                        className="hidden"
                                        accept="image/*,video/*"
                                        multiple={!newForm.productVideo}
                                        onChange={(e) => {
                                            handleMediaUpload(e.target.files);
                                            e.target.value = "";
                                        }}
                                    />
                                    <div className="flex items-center justify-center gap-3 text-gray-500">
                                        {uploadingMedia ? (
                                            <>
                                                <Loader2 size={22} className="animate-spin text-emerald-600" />
                                                <span className="text-sm font-bold">Uploading...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Upload size={22} className="text-emerald-500" />
                                                <div className="text-center">
                                                    <p className="text-sm font-bold">Add product photos / video</p>
                                                    <p className="text-xs text-gray-400 mt-1">
                                                        JPG, PNG, WEBP, MP4, WEBM (max 30MB per file, up to 8 photos + 1 video)
                                                    </p>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                                {/* Preview of uploaded media */}
                                {(newForm.productImages.length > 0 || newForm.productVideo) && (
                                    <div className="mt-3 grid grid-cols-4 gap-2">
                                        {newForm.productImages.map((img, i) => (
                                            <div key={img} className="relative group aspect-square rounded-xl overflow-hidden border border-gray-200">
                                                <img src={img} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                                                {i === 0 && (
                                                    <span className="absolute top-1 left-1 text-[0.625rem] font-black bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                                                        Cover
                                                    </span>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setNewForm((f) => ({
                                                            ...f,
                                                            productImages: f.productImages.filter((x) => x !== img),
                                                        }))
                                                    }
                                                    className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition"
                                                >
                                                    <X size={12} />
                                                </button>
                                            </div>
                                        ))}
                                        {newForm.productVideo && (
                                            <div className="relative group aspect-square rounded-xl overflow-hidden border-2 border-emerald-400 bg-gray-900">
                                                <video src={newForm.productVideo} className="w-full h-full object-cover" />
                                                <span className="absolute top-1 left-1 text-[0.625rem] font-black bg-blue-600 text-white px-2 py-0.5 rounded-full flex items-center gap-1">
                                                    <Play size={10} /> Video
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => setNewForm((f) => ({ ...f, productVideo: "" }))}
                                                    className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition"
                                                >
                                                    <X size={12} />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* ---- Name & basics ---- */}
                            <div>
                                <label className="block text-sm font-bold text-gray-900 mb-2">
                                    Product name *
                                </label>
                                <input
                                    type="text"
                                    value={newForm.title}
                                    onChange={(e) => setNewForm((f) => ({ ...f, title: e.target.value }))}
                                    required
                                    placeholder="E.g. Fair-trade canvas tote, Basic support package..."
                                    className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                                        <Tag size={14} className="text-gray-400" />
                                        Brand
                                    </label>
                                    <input
                                        type="text"
                                        value={newForm.brand}
                                        onChange={(e) => setNewForm((f) => ({ ...f, brand: e.target.value }))}
                                        placeholder="E.g. Tu Te Shop"
                                        className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                                        <Layers size={14} className="text-gray-400" />
                                        Category
                                    </label>
                                    <input
                                        type="text"
                                        value={newForm.category}
                                        onChange={(e) => setNewForm((f) => ({ ...f, category: e.target.value }))}
                                        placeholder="E.g. Rewards, Fashion, F&B..."
                                        className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                                    />
                                </div>
                            </div>

                            {/* ---- Price ---- */}
                            <div className="p-4 bg-orange-50/60 border border-orange-100 rounded-2xl space-y-4">
                                <div className="flex items-center gap-2 text-sm font-black text-orange-700">
                                    <Percent size={16} />
                                    Price
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-900 mb-2">
                                        Product price (selling price) *
                                    </label>
                                    <CurrencyInput
                                        name="minAmount"
                                        value={newForm.minAmount}
                                        onChange={(value) => setNewForm((f) => ({ ...f, minAmount: value }))}
                                        placeholder="50.000"
                                        required
                                        min="1000"
                                        step="1000"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-900 mb-2">
                                        Original price (reference price)
                                    </label>
                                    <CurrencyInput
                                        name="maxAmount"
                                        value={newForm.maxAmount}
                                        onChange={(value) => setNewForm((f) => ({ ...f, maxAmount: value }))}
                                        placeholder="80.000"
                                        min="1000"
                                        step="1000"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        Show the original price crossed out, with the discount percent
                                    </p>
                                    {newForm.minAmount && newForm.maxAmount && parseFloat(newForm.maxAmount) > parseFloat(newForm.minAmount) && (
                                        <div className="inline-block mt-2 px-2.5 py-1 bg-red-600 text-white text-xs font-black rounded-lg">
                                            {Math.round(((parseFloat(newForm.maxAmount) - parseFloat(newForm.minAmount)) / parseFloat(newForm.maxAmount)) * 100)}% off
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* ---- Pre-order ---- */}
                            <div className={`flex items-center justify-between gap-4 rounded-2xl border p-4 transition ${newForm.isPreorder ? "border-amber-300 bg-amber-50" : "border-gray-200 bg-gray-50"}`}>
                                <div className="flex items-center gap-3">
                                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${newForm.isPreorder ? "bg-amber-100" : "bg-white"}`}>
                                        <Calendar size={19} className={newForm.isPreorder ? "text-amber-700" : "text-gray-500"} />
                                    </div>
                                    <div>
                                        <div className="font-semibold text-gray-900 text-sm">Allow preorders</div>
                                        <div className="text-xs text-gray-500">Turn on to take orders before the product is ready</div>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={newForm.isPreorder}
                                    aria-label="Allow preorders"
                                    onClick={() => setNewForm((f) => ({ ...f, isPreorder: !f.isPreorder, deliveryDate: f.isPreorder ? "" : f.deliveryDate }))}
                                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${newForm.isPreorder ? "bg-amber-500" : "bg-gray-300"}`}
                                >
                                    <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${newForm.isPreorder ? "translate-x-6" : "translate-x-1"}`} />
                                </button>
                            </div>

                            {newForm.isPreorder && (
                                <div className="grid grid-cols-2 gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                                    <div>
                                        <label className="block text-sm font-bold text-gray-900 mb-2">Online deposit (%)</label>
                                        <input type="number" name="onlineDepositPercent" value={newForm.onlineDepositPercent} onChange={(event) => setNewForm((f) => ({ ...f, onlineDepositPercent: Number(event.target.value) }))} min="1" max="99" step="1" required className="w-full px-4 py-3 border border-amber-200 rounded-xl bg-white" />
                                        <p className="text-xs text-gray-600 mt-1">Retention rate when you cancel online.</p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-gray-900 mb-2">COD deposit (%)</label>
                                        <input type="number" name="codDepositPercent" value={newForm.codDepositPercent} onChange={(event) => setNewForm((f) => ({ ...f, codDepositPercent: Number(event.target.value) }))} min="1" max="99" step="1" required className="w-full px-4 py-3 border border-amber-200 rounded-xl bg-white" />
                                        <p className="text-xs text-gray-600 mt-1">The rest is paid on delivery.</p>
                                    </div>
                                </div>
                            )}

                            {/* ---- Stock & shipping ---- */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                                        <Boxes size={14} className="text-gray-400" />
                                        Stock
                                    </label>
                                    <input
                                        type="number"
                                        value={newForm.stock}
                                        onChange={(e) => setNewForm((f) => ({ ...f, stock: e.target.value }))}
                                        min="1"
                                        placeholder="e.g. 100"
                                        className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Quantity still available</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-gray-900 mb-2">
                                        Expected delivery date {newForm.isPreorder ? "*" : ""}
                                    </label>
                                    <DateInput
                                        value={newForm.deliveryDate}
                                        onChange={(value) =>
                                            setNewForm((f) => ({ ...f, deliveryDate: value }))
                                        }
                                        placeholder="dd/mm/yyyy"
                                        required={newForm.isPreorder}
                                        min={new Date().toISOString().split("T")[0]}
                                    />
                                </div>
                            </div>

                            {/* ---- Detailed description ---- */}
                            <div>
                                <label className="block text-sm font-bold text-gray-900 mb-2">
                                    Detailed description
                                </label>
                                <textarea
                                    value={newForm.description}
                                    onChange={(e) =>
                                        setNewForm((f) => ({ ...f, description: e.target.value }))
                                    }
                                    rows={5}
                                    placeholder="Describe the material, size, color, ingredients, terms of use, and included benefits..."
                                    className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition resize-none"
                                />
                            </div>

                            <SharePreview
                                title={newForm.title}
                                description={newForm.description}
                                image={newForm.productImages?.[0] || null}
                                path="/products/san-pham"
                            />

                            {/* Status toggle */}
                            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                                <div className="flex items-center gap-3">
                                    <div
                                        className={`w-10 h-10 rounded-2xl flex items-center justify-center ${newForm.isActive ? "bg-green-100" : "bg-gray-100"}`}
                                    >
                                        {newForm.isActive ? (
                                            <Eye className="text-green-600" size={20} />
                                        ) : (
                                            <EyeOff className="text-gray-600" size={20} />
                                        )}
                                    </div>
                                    <div>
                                        <div className="font-semibold text-gray-900 text-sm">
                                            {newForm.isActive ? "Activate now" : "Pause"}
                                        </div>
                                        <div className="text-xs text-gray-500">
                                            {newForm.isActive
                                                ? "The product will show on your page"
                                                : "The product will be hidden from the list"}
                                        </div>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setNewForm((f) => ({ ...f, isActive: !f.isActive }))
                                    }
                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${newForm.isActive ? "bg-green-600" : "bg-gray-200"}`}
                                >
                                    <span
                                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${newForm.isActive ? "translate-x-6" : "translate-x-1"}`}
                                    />
                                </button>
                            </div>
                        </form>
                    )}
                </div>

                {/* Footer */}
                <div className="px-8 py-4 border-t border-gray-100 flex gap-3">
                    {step !== "choose" && (
                        <button
                            type="button"
                            onClick={() => setStep("choose")}
                            className="flex-1 px-5 py-2.5 border border-gray-200 text-gray-600 rounded-full text-sm font-bold hover:bg-gray-50 transition"
                        >
                            ← Back
                        </button>
                    )}
                    {step === "createNew" && (
                        <button
                            type="submit"
                            onClick={handleCreateNew as any}
                            disabled={submitting || !newForm.title || !newForm.minAmount}
                            className="flex-1 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-full text-sm font-black hover:shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {submitting ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <Check size={16} />
                            )}
                            {submitting ? "Creating..." : "Create product"}
                        </button>
                    )}
                    {step === "choose" && (
                        <button
                            type="button"
                            onClick={close}
                            className="flex-1 px-5 py-2.5 border border-gray-200 text-gray-600 rounded-full text-sm font-bold hover:bg-gray-50 transition"
                        >
                            Close
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
