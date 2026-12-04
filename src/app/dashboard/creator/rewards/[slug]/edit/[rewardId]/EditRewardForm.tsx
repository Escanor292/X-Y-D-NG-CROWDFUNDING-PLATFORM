"use client";

import { SharePreview } from "@/components/shared/SharePreview";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Gift, Package, Calendar, FileText, Eye, EyeOff, Users, AlertTriangle } from "lucide-react";
import { DateInput } from "@/components/shared/DateInput";
import { CurrencyInput } from "@/components/shared/CurrencyInput";
import QuickAiWriter from "@/components/ai/QuickAiWriter";
import AiImageFill from "@/components/ai/AiImageFill";

interface Reward {
    id: string;
    title: string;
    description: string | null;
    productImages?: string[] | null;
    minAmount: number;
    maxQuantity: number | null;
    deliveryDate: string | null;
    isPreorder: boolean;
    onlineDepositPercent: number;
    codDepositPercent: number;
    isActive: boolean;
    availability?: "AVAILABLE" | "DEVELOPMENT";
    fulfillmentType?: "PHYSICAL" | "EMAIL" | "DOWNLOAD" | "LICENSE_KEY" | "DIGITAL_COMIC";
    _count: {
        pledges: number;
    };
    campaign: {
        id: string;
        slug: string;
        title: string;
        campaignCode: string;
        status: string;
    } | null;
    successHref?: string;
}

interface EditRewardFormProps {
    reward: Reward;
}

export default function EditRewardForm({ reward }: EditRewardFormProps) {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        title: reward.title,
        description: reward.description || "",
        productImages: Array.isArray(reward.productImages) ? reward.productImages : [],
        minAmount: reward.minAmount.toString(),
        maxQuantity: reward.maxQuantity?.toString() || "",
        deliveryDate: reward.deliveryDate || "",
        isPreorder: reward.isPreorder === true,
        onlineDepositPercent: reward.onlineDepositPercent ?? 30,
        codDepositPercent: reward.codDepositPercent ?? 50,
        isActive: reward.isActive,
        availability: reward.availability || "AVAILABLE",
        fulfillmentType: reward.fulfillmentType || "PHYSICAL",
    });

    const hasPledges = reward._count.pledges > 0;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.isPreorder && !formData.deliveryDate) {
            toast.error("Please choose an expected delivery date for the pre-order product");
            return;
        }
        setIsLoading(true);

        try {
            const response = await fetch(`/api/rewards/${reward.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    title: formData.title,
                    description: formData.description || null,
                    productImages: formData.productImages,
                    minAmount: parseFloat(formData.minAmount),
                    maxQuantity: formData.maxQuantity ? parseInt(formData.maxQuantity) : null,
                    deliveryDate: formData.isPreorder && formData.deliveryDate ? new Date(formData.deliveryDate) : null,
                    isPreorder: formData.isPreorder,
                    onlineDepositPercent: Number(formData.onlineDepositPercent),
                    codDepositPercent: Number(formData.codDepositPercent),
                    isActive: formData.isActive,
                    availability: formData.availability,
                    fulfillmentType: formData.fulfillmentType,
                }),
            });

            if (!response.ok) {
                throw new Error("Could not update the reward");
            }

            toast.success("Reward updated!");
            router.push(
                reward.successHref
                || (reward.campaign ? `/dashboard/creator/rewards/${reward.campaign.slug}` : "/dashboard/creator/projects")
            );
        } catch (error) {
            toast.error("Error updating gift");
        } finally {
            setIsLoading(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const toggleActive = () => {
        setFormData(prev => ({ ...prev, isActive: !prev.isActive }));
    };

    return (
        <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden">
            <div className="px-8 py-6 border-b border-gray-100">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-pgreen/10 rounded-2xl flex items-center justify-center">
                        <Gift className="text-pgreen" size={24} />
                    </div>
                    <div className="flex-1">
                        <h2 className="text-xl font-bold text-gray-900">Edit reward</h2>
                        <p className="text-gray-500 text-sm">Update reward tier details</p>
                    </div>
                    {hasPledges && (
                        <div className="flex items-center gap-2 px-3 py-2 bg-tblue/10 rounded-xl">
                            <Users className="text-tblue" size={16} />
                            <span className="text-sm font-semibold text-tblue">
                                {reward._count.pledges} selections
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {hasPledges && (
                <div className="px-8 py-4 bg-amber-50 border-b border-amber-100">
                    <div className="flex items-start gap-3">
                        <AlertTriangle className="text-amber-600 flex-shrink-0 mt-0.5" size={20} />
                        <div>
                            <h4 className="font-semibold text-amber-800">Notes when editing</h4>
                            <p className="text-sm text-amber-700 mt-1">
                                {reward._count.pledges} people have already chosen this reward. Changing the details can affect the promise made to supporters.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <AiImageFill
                    images={formData.productImages}
                    onImagesChange={(images) => setFormData((prev) => ({ ...prev, productImages: images }))}
                    title={formData.title}
                    description={formData.description}
                    onDraft={(draft) =>
                        setFormData((prev) => ({
                            ...prev,
                            title: draft.title || prev.title,
                            description: draft.description || prev.description,
                        }))
                    }
                    onClear={() => setFormData((prev) => ({ ...prev, title: "", description: "" }))}
                    actions={
                        <QuickAiWriter
                            task="product"
                            defaultTitle={formData.title}
                            onApply={(content) => setFormData((prev) => ({ ...prev, description: content }))}
                            label="Viết mô tả từ ghi chú"
                        />
                    }
                />

                {/* Title */}
                <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Reward name *
                    </label>
                    <input
                        type="text"
                        name="title"
                        value={formData.title}
                        onChange={handleInputChange}
                        required
                        placeholder="E.g. Basic support package, First product..."
                        className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-pgreen/30 focus:border-transparent transition"
                    />
                </div>

                {/* Description */}
                <div>
                    <label className="mb-2 block text-sm font-semibold text-gray-900">
                        Detailed description
                    </label>
                    <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleInputChange}
                        rows={4}
                        placeholder="Details of the reward, benefits, and conditions..."
                        className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-pgreen/30 focus:border-transparent transition resize-none"
                    />
                </div>

                <SharePreview
                    title={formData.title}
                    description={formData.description}
                    path="/products/san-pham"
                />

                {/* Product Type */}
                <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Product or reward type *
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <button
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, availability: "AVAILABLE", deliveryDate: "" }))}
                            className={`rounded-2xl border p-4 text-left transition ${formData.availability === "AVAILABLE" ? "border-pgreen bg-fgreen/10 ring-2 ring-pgreen/20" : "border-gray-200 hover:border-pgreen/40"}`}
                        >
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-fgreen/15">
                                    <Package className="text-pgreen" size={20} />
                                </div>
                                <div>
                                    <div className="font-semibold text-gray-900">In stock</div>
                                    <div className="text-xs text-gray-500">Sold like an e-commerce product</div>
                                </div>
                            </div>
                        </button>
                        <button
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, availability: "DEVELOPMENT" }))}
                            className={`rounded-2xl border p-4 text-left transition ${formData.availability === "DEVELOPMENT" ? "border-dblue bg-blue-50 ring-2 ring-dblue/20" : "border-gray-200 hover:border-dblue/40"}`}
                        >
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50">
                                    <FileText className="text-dblue" size={20} />
                                </div>
                                <div>
                                    <div className="font-semibold text-gray-900">In development</div>
                                    <div className="text-xs text-gray-500">Support in advance; an estimated delivery date may be required</div>
                                </div>
                            </div>
                        </button>
                    </div>
                </div>

                {/* Pre-order toggle */}
                <div className={`flex items-center justify-between gap-4 rounded-2xl border p-4 transition ${formData.isPreorder ? 'border-amber-300 bg-amber-50' : 'border-gray-200 bg-gray-50'}`}>
                    <div className="flex items-center gap-3">
                        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${formData.isPreorder ? 'bg-amber-100' : 'bg-white'}`}>
                            <Calendar className={formData.isPreorder ? 'text-amber-700' : 'text-gray-500'} size={20} />
                        </div>
                        <div>
                            <div className="font-semibold text-gray-900">Allow preorders</div>
                            <div className="text-xs text-gray-500">Turn on when the product is set to ship on a future date</div>
                        </div>
                    </div>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={formData.isPreorder}
                        aria-label="Allow preorders"
                        onClick={() => setFormData(prev => ({ ...prev, isPreorder: !prev.isPreorder, deliveryDate: prev.isPreorder ? '' : prev.deliveryDate }))}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${formData.isPreorder ? 'bg-amber-500' : 'bg-gray-300'}`}
                    >
                        <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${formData.isPreorder ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">How you receive the product *</label>
                    <select
                        value={formData.fulfillmentType}
                        onChange={(event) => setFormData(prev => ({ ...prev, fulfillmentType: event.target.value as typeof prev.fulfillmentType }))}
                        className="w-full px-4 py-3 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-pgreen/30 focus:border-transparent transition"
                    >
                        <option value="PHYSICAL">Physical product — home delivery/COD</option>
                        <option value="EMAIL">Digital goods — send by email</option>
                        <option value="DOWNLOAD">Digital goods — Purchased Library</option>
                        <option value="LICENSE_KEY">License key — Library</option>
                        <option value="DIGITAL_COMIC">Digital stories — Purchased library</option>
                    </select>
                    <p className="text-xs text-gray-500 mt-1">COD applies only to in-stock physical products.</p>
                </div>

                {/* Min Amount */}
                <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Minimum support amount *
                        {hasPledges && (
                            <span className="text-amber-600 text-xs ml-2">
                                (Be careful — people have already pledged)
                            </span>
                        )}
                    </label>
                    <CurrencyInput
                        name="minAmount"
                        value={formData.minAmount}
                        onChange={(value) => setFormData(prev => ({ ...prev, minAmount: value }))}
                        placeholder="50.000"
                        required
                        min="1000"
                        step="1000"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                        Minimum amount required to receive this reward (₫)
                    </p>
                </div>

                {/* Max Quantity */}
                <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Limited quantity
                    </label>
                    <div className="relative">
                        <Package className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="number"
                            name="maxQuantity"
                            value={formData.maxQuantity}
                            onChange={handleInputChange}
                            min="1"
                            placeholder="Leave blank for no limit"
                            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-pgreen/30 focus:border-transparent transition"
                        />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                        Maximum number that can be issued (leave blank for no limit)
                    </p>
                </div>

                {/* Pre-order delivery date */}
                {formData.isPreorder && <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Estimated delivery date *
                    </label>
                    <DateInput
                        value={formData.deliveryDate}
                        onChange={(value) => setFormData(prev => ({ ...prev, deliveryDate: value }))}
                        placeholder="dd/mm/yyyy"
                        required
                        min={new Date().toISOString().split('T')[0]}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                        This date is shown to customers before they order.
                    </p>
                </div>}

                {formData.isPreorder && (
                    <div className="grid gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-sm font-semibold text-gray-900 mb-2">Online deposit (%)</label>
                            <input type="number" name="onlineDepositPercent" value={formData.onlineDepositPercent} onChange={handleInputChange} min="1" max="99" step="1" required className="w-full rounded-xl border border-amber-200 bg-white px-4 py-3" />
                            <p className="mt-1 text-xs text-gray-600">Retention rate if the buyer cancels the online order.</p>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-900 mb-2">COD deposit (%)</label>
                            <input type="number" name="codDepositPercent" value={formData.codDepositPercent} onChange={handleInputChange} min="1" max="99" step="1" required className="w-full rounded-xl border border-amber-200 bg-white px-4 py-3" />
                            <p className="mt-1 text-xs text-gray-600">Upfront deposit rate; the rest is paid on delivery.</p>
                        </div>
                    </div>
                )}

                {/* Status Toggle */}
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                    <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${formData.isActive ? 'bg-fgreen/10' : 'bg-gray-100'
                            }`}>
                            {formData.isActive ? (
                                <Eye className="text-pgreen" size={20} />
                            ) : (
                                <EyeOff className="text-gray-600" size={20} />
                            )}
                        </div>
                        <div>
                            <div className="font-semibold text-gray-900">
                                {formData.isActive ? 'Active' : 'Pause'}
                            </div>
                            <div className="text-sm text-gray-500">
                                {formData.isActive
                                    ? 'Gift visible to supporters'
                                    : 'Gift hidden from the list'
                                }
                            </div>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={toggleActive}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${formData.isActive ? 'bg-pgreen' : 'bg-gray-200'
                            }`}
                    >
                        <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${formData.isActive ? 'translate-x-6' : 'translate-x-1'
                                }`}
                        />
                    </button>
                </div>

                {/* Submit Buttons */}
                <div className="flex gap-4 pt-6">
                    <button
                        type="button"
                        onClick={() => router.back()}
                        className="flex-1 px-6 py-3 border border-gray-200 text-gray-600 rounded-2xl font-semibold hover:bg-gray-50 transition"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isLoading || !formData.title || !formData.minAmount}
                        className="flex-1 px-6 py-3 gradient-green text-white rounded-2xl font-semibold hover:shadow-lg hover:shadow-green-200 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isLoading ? 'Updating...' : 'Update reward'}
                    </button>
                </div>
            </form>
        </div>
    );
}