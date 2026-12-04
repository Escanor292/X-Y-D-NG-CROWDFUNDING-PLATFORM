"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MultipleImageUpload } from "@/components/shared/MultipleImageUpload";
import { SharePreview } from "@/components/shared/SharePreview";
import { DateInput } from "@/components/shared/DateInput";
import { ProductionEditor } from "@/components/editor";
import { EDITOR_PLACEHOLDERS } from "@/lib/editor/constants";
import { toast } from "sonner";
import { Save, Target, AlignLeft, Image as ImageIcon, Calendar, Tags, X } from "lucide-react";
import LiveLinkField from "@/components/live/LiveLinkField";
import { CategorySelector } from "@/components/create-campaign/category-selector";
import { StarterTagsSelector } from "@/components/create-campaign/starter-tags-selector";
import { BlogSelector } from "@/components/create-campaign/blog-selector";
import type { MainCategory } from "@/types/taxonomy";
import { MAIN_CATEGORIES } from "@/types/taxonomy";
import { validateTaxonomySelection, sanitizeSelectedTags, getInvalidTagsForNewCategory, getTagsByIds } from "@/lib/taxonomy-helpers";
import Link from "next/link";
import CampaignSubmitBar from "@/components/campaign/CampaignSubmitBar";
import { campaignModerationLabel } from "@/lib/moderation/policy";
import { CampaignTypePicker, FundingModelPicker } from "@/components/create-campaign/funding-fields";
import { canEditFundingModel, type FundingModel } from "@/lib/funding-model";
import QuickAiWriter from "@/components/ai/QuickAiWriter";
import { parseCampaignHeadline } from "@/lib/ai/quick-assist";

interface Reward {
  id: string;
  title: string;
  description: string | null;
  minAmount: number;
  maxQuantity: number | null;
  deliveryDate: Date | null;
  isActive: boolean;
}

interface Campaign {
  id: string;
  slug: string;
  title: string;
  description: string;
  longDescription: string | null;
  imageUrl: string | null;
  images: string[];
  videoUrl: string | null;
  category: string;
  tags?: string[];
  type?: "REWARD" | "DONATION";
  fundingModel?: FundingModel;
  goalAmount: number;
  endDate: Date | null;
  status?: string;
  rejectionReason?: string | null;
  successPledgeCount?: number;
  rewards: Reward[];
}

interface CampaignEditFormProps {
  campaign: Campaign;
}

export default function CampaignEditForm({ campaign }: CampaignEditFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: campaign.title,
    tagline: campaign.description,
    description: campaign.longDescription || "",
    goalAmount: campaign.goalAmount,
    mainCategory: (campaign.category && MAIN_CATEGORIES.includes(campaign.category as any))
      ? (campaign.category as MainCategory)
      : null,
    starterTags: ((campaign as any).tags || campaign.tags || []) as string[],
    campaignType: (campaign.type === "DONATION" ? "DONATION" : "REWARD") as "REWARD" | "DONATION",
    fundingModel: (campaign.fundingModel === "KEEP_IT_ALL" ? "KEEP_IT_ALL" : "ALL_OR_NOTHING") as FundingModel,
    imageUrl: campaign.imageUrl || "",
    images: Array.isArray(campaign.images) ? campaign.images : [],
    videoUrl: campaign.videoUrl || "",
    endDate: campaign.endDate ? new Date(campaign.endDate).toISOString().split('T')[0] : "",
    linkedBlogIds: ((campaign as any).linkedBlogIds || []) as string[], // Load linked blogs
  });

  console.log("[CampaignEditForm] Initial data:", {
    campaignCategory: campaign.category,
    isValidCategory: campaign.category && MAIN_CATEGORIES.includes(campaign.category as any),
    mainCategory: formData.mainCategory,
    imageUrl: campaign.imageUrl,
    images: campaign.images,
    formDataImages: Array.isArray(campaign.images) ? campaign.images : []
  });

  const [showCategoryChangeWarning, setShowCategoryChangeWarning] = useState(false);
  const [pendingCategory, setPendingCategory] = useState<MainCategory | null>(null);

  const [displayAmount, setDisplayAmount] = useState(
    Number(campaign.goalAmount).toLocaleString("de-DE")
  );

  const formatVNDInput = (value: string) => {
    const numericValue = value.replace(/\D/g, "");
    if (!numericValue) return "";
    return Number(numericValue).toLocaleString("de-DE");
  };

  const handleCategoryChange = (newCategory: MainCategory) => {
    // If there are selected tags, check if they're valid for the new category
    if (formData.starterTags.length > 0) {
      const invalidTags = getInvalidTagsForNewCategory(
        formData.starterTags,
        newCategory
      );

      if (invalidTags.length > 0) {
        // Show warning
        setPendingCategory(newCategory);
        setShowCategoryChangeWarning(true);
        return;
      }
    }

    // No conflicts, change category directly
    setFormData({
      ...formData,
      mainCategory: newCategory,
    });
  };

  const handleConfirmCategoryChange = () => {
    if (!pendingCategory) return;

    // Sanitize tags for new category
    const sanitizedTags = sanitizeSelectedTags(
      formData.starterTags,
      pendingCategory
    );

    setFormData({
      ...formData,
      mainCategory: pendingCategory,
      starterTags: sanitizedTags,
    });

    setShowCategoryChangeWarning(false);
    setPendingCategory(null);
  };

  const handleCancelCategoryChange = () => {
    setShowCategoryChangeWarning(false);
    setPendingCategory(null);
  };

  const handleTagsChange = (tags: string[]) => {
    setFormData({
      ...formData,
      starterTags: tags,
    });
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    const formatted = formatVNDInput(rawValue);
    const numeric = Number(rawValue.replace(/\D/g, ""));

    setDisplayAmount(formatted);
    setFormData({ ...formData, goalAmount: numeric });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate taxonomy
    const taxonomyValidation = validateTaxonomySelection({
      mainCategory: formData.mainCategory,
      starterTags: formData.starterTags,
    });

    if (!taxonomyValidation.isValid) {
      toast.error(taxonomyValidation.errors[0]);
      return;
    }

    // Validate required fields with specific messages
    const missingFields: string[] = [];
    if (!formData.title) missingFields.push("Campaign name");
    if (!formData.tagline) missingFields.push("Short description");
    if (!formData.description) missingFields.push("Detailed content");
    if (!formData.imageUrl) missingFields.push("Cover image");
    if (!formData.goalAmount || formData.goalAmount <= 0) missingFields.push("Funding goal");
    if (!formData.endDate) missingFields.push("Campaign deadline");

    if (missingFields.length > 0) {
      toast.error(`Please fill in: ${missingFields.join(", ")}`);
      return;
    }

    setLoading(true);
    const promise = fetch(`/api/campaigns/${campaign.slug}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    }).then(async (res) => {
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Error updating campaign");
      }
      return res.json();
    });

    toast.promise(promise, {
      loading: 'Updating campaign...',
      success: () => {
        router.push("/dashboard/creator");
        router.refresh();
        return '✅ Campaign updated successfully!';
      },
      error: (err) => err.message,
    });

    promise.finally(() => setLoading(false));
  };

  const invalidTagsForPendingCategory = pendingCategory
    ? getInvalidTagsForNewCategory(formData.starterTags, pendingCategory)
    : [];

  const invalidTagObjects = getTagsByIds(invalidTagsForPendingCategory);

  return (
    <div className="max-w-4xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-8">

        {/* Category Change Warning Modal */}
        {showCategoryChangeWarning && pendingCategory && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
              <h3 className="text-lg font-bold text-gray-900">
                Confirm category change
              </h3>
              <p className="text-sm text-gray-600">
                You are changing the category from{" "}
                <span className="font-semibold">{formData.mainCategory}</span> sang{" "}
                <span className="font-semibold">{pendingCategory}</span>.
              </p>
              <p className="text-sm text-gray-600">
                These tags will be removed because they do not fit the new category:
              </p>
              <div className="flex flex-wrap gap-2 p-3 bg-red-50 rounded-lg">
                {invalidTagObjects.map((tag) => (
                  <span
                    key={tag.id}
                    className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700"
                  >
                    {tag.label}
                  </span>
                ))}
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCancelCategoryChange}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCategoryChange}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Block 1: Basics */}
        <div className="bg-white p-8 sm:p-10 rounded-4xl border border-gray-100 shadow-soft">
          <div className="flex items-center gap-3 mb-8 pb-4 border-b border-gray-50">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <AlignLeft size={20} />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Basic info</h2>
          </div>

          <div className="space-y-8">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-gray-900">
                  Campaign name <span className="text-red-500">*</span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="text-gray-400 font-normal text-sm">Max 60 characters</span>
                  <QuickAiWriter
                    task="campaign-headline"
                    defaultTitle={formData.title}
                    defaultBrief={formData.tagline}
                    onApply={(text) => {
                      const headline = parseCampaignHeadline(text);
                      setFormData((prev) => ({
                        ...prev,
                        title: headline.title ? headline.title.slice(0, 60) : prev.title,
                        tagline: headline.tagline || prev.tagline,
                      }));
                    }}
                    label="AI gợi ý tiêu đề"
                  />
                </span>
              </div>
              <Input
                required
                className="text-lg py-6 focus-ring rounded-xl bg-slate-50 border-gray-200"
                placeholder="Example: Green energy for a highland village..."
                value={formData.title}
                maxLength={60}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </div>

            <div className="space-y-3">
              <label className="text-sm font-bold text-gray-900">
                Short description (tagline) <span className="text-red-500">*</span>
              </label>
              <Input
                required
                className="py-5 focus-ring rounded-xl bg-slate-50 border-gray-200"
                placeholder="The shortest, most compelling summary of your campaign..."
                value={formData.tagline}
                onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Block 2: Story & media */}
        <div className="bg-white p-8 sm:p-10 rounded-4xl border border-gray-100 shadow-soft">
          <div className="flex items-center gap-3 mb-8 pb-4 border-b border-gray-50">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ImageIcon size={20} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Story & Media</h2>
              <p className="text-sm text-gray-500 font-medium">A good story with strong images draws more attention.</p>
            </div>
          </div>

          <div className="space-y-10">
            <div className="space-y-3">
              <label className="text-sm font-bold text-gray-900">
                Campaign image <span className="text-red-500">*</span>
              </label>
              <div className="bg-slate-50 p-6 rounded-2xl border border-dashed border-gray-300">
                <MultipleImageUpload
                  label="Upload image (recommended ratio 16:9)"
                  images={formData.images}
                  onChange={(images) => {
                    console.log("[EditCampaign] Images updated:", images);
                    setFormData(prev => ({ ...prev, images }));
                  }}
                  mainImage={formData.imageUrl}
                  onMainImageChange={(url) => {
                    console.log("[EditCampaign] Main image updated:", url);
                    setFormData(prev => ({ ...prev, imageUrl: url }));
                  }}
                  maxImages={10}
                />
              </div>

              <LiveLinkField
                value={formData.videoUrl}
                onChange={(videoUrl) => setFormData({ ...formData, videoUrl })}
              />

              <SharePreview
                title={formData.title}
                description={formData.tagline || formData.description}
                image={formData.imageUrl}
                path={`/campaigns/${campaign.slug}`}
              />
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-bold text-gray-900">
                  Detailed content <span className="text-red-500">*</span>
                </label>
                <QuickAiWriter
                  task="campaign"
                  defaultTitle={formData.title}
                  defaultBrief={formData.tagline}
                  onApply={(content) => setFormData((prev) => ({ ...prev, description: content }))}
                  label="AI viết lại nội dung"
                />
              </div>
              <ProductionEditor
                content={formData.description}
                onChange={(content) => setFormData({ ...formData, description: content })}
                config={{
                  placeholder: EDITOR_PLACEHOLDERS.CAMPAIGN_DESCRIPTION,
                  autosave: false,
                  enableBubbleMenu: true,
                }}
              />
            </div>
          </div>
        </div>

        {/* Block 3: Goal & schedule */}
        <div className="bg-white p-8 sm:p-10 rounded-4xl border border-gray-100 shadow-soft">
          <div className="flex items-center gap-3 mb-8 pb-4 border-b border-gray-50">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Target size={20} />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Goal & schedule</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <label className="text-sm font-bold text-gray-900">
                Funding goal (₫) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">₫</span>
                <Input
                  type="text"
                  className="pl-10 text-lg font-black text-gray-900 py-6 focus-ring rounded-xl bg-slate-50 border-gray-200"
                  required
                  placeholder="1.000.000"
                  value={displayAmount}
                  onChange={handleAmountChange}
                />
              </div>
              <p className="text-xs text-gray-500 font-medium">Set an achievable goal to motivate the community.</p>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-bold text-gray-900">
                Campaign deadline <span className="text-red-500">*</span>
              </label>
              <DateInput
                value={formData.endDate}
                onChange={(value) => setFormData({ ...formData, endDate: value })}
                placeholder="dd/mm/yyyy"
                required
                min={new Date().toISOString().split('T')[0]} // Do not allow a past date
              />
              <p className="text-xs text-gray-500 font-medium">The maximum length is usually 30 - 60 days.</p>
            </div>
          </div>

          <div className="mt-8 space-y-8 border-t border-gray-100 pt-8">
            <CampaignTypePicker
              value={formData.campaignType}
              onChange={(campaignType) => setFormData({ ...formData, campaignType })}
            />
            <FundingModelPicker
              value={formData.fundingModel}
              onChange={(fundingModel) => setFormData({ ...formData, fundingModel })}
              locked={!canEditFundingModel(campaign.status)}
            />
          </div>
        </div>

        {/* Block 4: Category & tags */}
        <div className="bg-white p-8 sm:p-10 rounded-4xl border border-gray-100 shadow-soft">
          <div className="flex items-center gap-3 mb-8 pb-4 border-b border-gray-50">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Tags size={20} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Campaign category</h2>
              <p className="text-sm text-gray-500 font-medium">Help supporters find your campaign easily</p>
            </div>
          </div>

          <div className="space-y-8">
            <CategorySelector
              selectedCategory={formData.mainCategory}
              onCategoryChange={handleCategoryChange}
            />

            <div className="border-t border-gray-100 pt-8">
              <StarterTagsSelector
                mainCategory={formData.mainCategory}
                selectedTags={formData.starterTags}
                onTagsChange={handleTagsChange}
              />
            </div>

            <div className="border-t border-gray-100 pt-8">
              <BlogSelector
                selectedBlogIds={formData.linkedBlogIds}
                onBlogsChange={(blogIds) => setFormData({ ...formData, linkedBlogIds: blogIds })}
              />
            </div>
          </div>
        </div>

        <div className="pt-4 flex gap-4">
          <button
            type="submit"
            disabled={loading}
            className={`
                flex-1 btn-primary px-12 py-5 text-lg shadow-[0_8px_30px_rgb(37,99,235,0.3)]
                ${loading ? "opacity-70 cursor-not-allowed" : ""}
             `}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Updating...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <Save size={20} />
                Save changes
              </span>
            )}
          </button>
          <Link
            href="/dashboard/creator"
            className="px-8 py-5 bg-gray-100 text-gray-900 rounded-xl font-bold hover:bg-gray-200 transition flex items-center justify-center gap-2"
          >
            <X size={20} />
            Cancel
          </Link>
        </div>
        {campaign.status && (
          <div className="mt-6 rounded-2xl border border-gray-100 bg-white p-5">
            <div className="mb-2 text-xs font-black uppercase tracking-widest text-gray-400">
              Status: {campaignModerationLabel(campaign.status)}
            </div>
            <CampaignSubmitBar
              slug={campaign.slug}
              status={campaign.status}
              rejectionReason={campaign.rejectionReason}
              successPledgeCount={campaign.successPledgeCount || 0}
            />
          </div>
        )}
      </form>
    </div>
  );
}
