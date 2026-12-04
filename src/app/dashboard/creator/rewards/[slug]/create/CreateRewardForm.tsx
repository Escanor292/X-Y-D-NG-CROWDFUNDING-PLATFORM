"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Gift, Package, Calendar, Eye, EyeOff } from "lucide-react";
import { DateInput } from "@/components/shared/DateInput";
import { CurrencyInput } from "@/components/shared/CurrencyInput";
import { SharePreview } from "@/components/shared/SharePreview";
import QuickAiWriter from "@/components/ai/QuickAiWriter";
import AiImageFill from "@/components/ai/AiImageFill";

interface Campaign {
    id: string;
    slug: string;
    title: string;
    campaignCode: string;
    status: string;
}

interface CreateRewardFormProps {
    campaign?: Campaign | null;
    projectId?: string;
    successHref?: string;
}

export default function CreateRewardForm({ campaign, projectId, successHref }: CreateRewardFormProps) {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        productImages: [] as string[],
        minAmount: "",
        maxQuantity: "",
        deliveryDate: "",
        isActive: true,
        availability: "AVAILABLE" as "AVAILABLE" | "DEVELOPMENT",
        isPreorder: false,
        onlineDepositPercent: 30,
        codDepositPercent: 50,
        fulfillmentType: "PHYSICAL" as "PHYSICAL" | "EMAIL" | "DOWNLOAD" | "LICENSE_KEY" | "DIGITAL_COMIC",
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!campaign?.id && !projectId) {
            toast.error("Missing a campaign or project to attach the product");
            return;
        }
        if (formData.isPreorder && !formData.deliveryDate) {
            toast.error("Please choose an expected delivery date for the pre-order");
            return;
        }
        setIsLoading(true);

        try {
            const response = await fetch("/api/rewards", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    campaignId: campaign?.id || undefined,
                    projectId: projectId || undefined,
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
                    availability: formData.isPreorder ? "DEVELOPMENT" : "AVAILABLE",
                    fulfillmentType: formData.fulfillmentType,
                    isIncludedInProject: Boolean(projectId || campaign?.id),
                }),
            });

            if (!response.ok) {
                throw new Error("Could not create reward");
            }

            toast.success(projectId && !campaign ? "Project product created!" : "Reward created!");
            router.push(successHref || (campaign ? `/dashboard/creator/rewards/${campaign.slug}` : "/dashboard/creator/projects"));
        } catch (error) {
            toast.error("Error creating gift");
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
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">{projectId && !campaign ? "Product info" : "Gift details"}</h2>
                        <p className="text-gray-500 text-sm">{projectId && !campaign ? "A project product, sold on its own or attached to a campaign later." : "With a reward: ship now or preorder. Pledging with no reward is a separate option."}</p>
                    </div>
                </div>
            </div>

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

                <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                        When is the reward delivered *
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <button
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, availability: "AVAILABLE", isPreorder: false, deliveryDate: "" }))}
                            className={`rounded-2xl border p-4 text-left transition ${!formData.isPreorder ? "border-pgreen bg-fgreen/10 ring-2 ring-pgreen/20" : "border-gray-200 hover:border-pgreen/40"}`}
                        >
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-fgreen/15">
                                    <Package className="text-pgreen" size={20} />
                                </div>
                                <div>
                                    <div className="font-semibold text-gray-900">Ships now</div>
                                    <div className="text-xs text-gray-500">In stock. Ships, or goes to your Library, right after payment</div>
                                </div>
                            </div>
                        </button>
                        <button
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, availability: "DEVELOPMENT", isPreorder: true }))}
                            className={`rounded-2xl border p-4 text-left transition ${formData.isPreorder ? "border-amber-400 bg-amber-50 ring-2 ring-amber-200" : "border-gray-200 hover:border-amber-300"}`}
                        >
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100">
                                    <Calendar className="text-amber-700" size={20} />
                                </div>
                                <div>
                                    <div className="font-semibold text-gray-900">Pre-order</div>
                                    <div className="text-xs text-gray-500">With reward, delivered on the expected date. A deposit can be collected</div>
                                </div>
                            </div>
                        </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                        No-reward support is not created here — use the no-reward pledge button on the campaign.
                    </p>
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
                    <p className="text-xs text-gray-500 mt-1">COD is only available for physical products that ship immediately.</p>
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Minimum support amount *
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
                </div>

                {formData.isPreorder && <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Expected delivery date *
                    </label>
                    <DateInput
                        value={formData.deliveryDate}
                        onChange={(value) => setFormData(prev => ({ ...prev, deliveryDate: value }))}
                        placeholder="dd/mm/yyyy"
                        required
                        min={new Date().toISOString().split('T')[0]}
                    />
                </div>}

                {formData.isPreorder && (
                    <div className="grid gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:grid-cols-2">
                        <div>
                            <label className="block text-sm font-semibold text-gray-900 mb-2">Online deposit (%)</label>
                            <input type="number" name="onlineDepositPercent" value={formData.onlineDepositPercent} onChange={handleInputChange} min="1" max="99" step="1" required className="w-full rounded-xl border border-amber-200 bg-white px-4 py-3" />
                            <p className="mt-1 text-xs text-gray-600">Paid in full online: retention rate if you cancel yourself.</p>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-900 mb-2">COD deposit (%)</label>
                            <input type="number" name="codDepositPercent" value={formData.codDepositPercent} onChange={handleInputChange} min="1" max="99" step="1" required className="w-full rounded-xl border border-amber-200 bg-white px-4 py-3" />
                            <p className="mt-1 text-xs text-gray-600">Pay the rest on delivery.</p>
                        </div>
                    </div>
                )}

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                    <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${formData.isActive ? 'bg-fgreen/10' : 'bg-gray-100'}`}>
                            {formData.isActive ? (
                                <Eye className="text-pgreen" size={20} />
                            ) : (
                                <EyeOff className="text-gray-600" size={20} />
                            )}
                        </div>
                        <div>
                            <div className="font-semibold text-gray-900">
                                {formData.isActive ? 'Activate now' : 'Pause'}
                            </div>
                            <div className="text-sm text-gray-500">
                                {formData.isActive
                                    ? 'Gift will be visible to supporters'
                                    : 'Gift will be hidden from the list'
                                }
                            </div>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={toggleActive}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${formData.isActive ? 'bg-pgreen' : 'bg-gray-200'}`}
                    >
                        <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${formData.isActive ? 'translate-x-6' : 'translate-x-1'}`}
                        />
                    </button>
                </div>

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
                        {isLoading ? 'Creating...' : (projectId && !campaign ? 'Create product' : 'Create reward')}
                    </button>
                </div>
            </form>
        </div>
    );
}
