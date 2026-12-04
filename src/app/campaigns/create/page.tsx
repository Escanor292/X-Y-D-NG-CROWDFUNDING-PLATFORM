"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImageUpload } from "@/components/shared/ImageUpload";
import { MultipleImageUpload } from "@/components/shared/MultipleImageUpload";
import { DateInput } from "@/components/shared/DateInput";
import { ProductionEditor } from "@/components/editor";
import { EDITOR_PLACEHOLDERS } from "@/lib/editor/constants";
import { toast } from "sonner";
import { Rocket, Target, AlignLeft, Image as ImageIcon, Calendar, Tags, AlertCircle } from "lucide-react";
import { CategorySelector } from "@/components/create-campaign/category-selector";
import { StarterTagsSelector } from "@/components/create-campaign/starter-tags-selector";
import { BlogSelector } from "@/components/create-campaign/blog-selector";
import type { MainCategory } from "@/types/taxonomy";
import { validateTaxonomySelection, sanitizeSelectedTags, getInvalidTagsForNewCategory, getTagsByIds } from "@/lib/taxonomy-helpers";
import { CampaignTypePicker, FundingModelPicker } from "@/components/create-campaign/funding-fields";
import LiveLinkField from "@/components/live/LiveLinkField";
import { SharePreview } from "@/components/shared/SharePreview";
import type { FundingModel } from "@/lib/funding-model";
import QuickAiWriter from "@/components/ai/QuickAiWriter";
import { parseCampaignHeadline } from "@/lib/ai/quick-assist";

export default function CreateCampaignPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    tagline: "",
    description: "",
    goalAmount: 1000000,
    mainCategory: null as MainCategory | null,
    starterTags: [] as string[],
    campaignType: "DONATION" as "REWARD" | "DONATION",
    fundingModel: "ALL_OR_NOTHING" as FundingModel,
    imageUrl: "",
    images: [] as string[],
    videoUrl: "",
    endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    linkedBlogIds: [] as string[],
  });

  const [showCategoryChangeWarning, setShowCategoryChangeWarning] = useState(false);
  const [pendingCategory, setPendingCategory] = useState<MainCategory | null>(null);

  const [displayAmount, setDisplayAmount] = useState("1.000.000");

  useEffect(() => {
    if (status === "loading") return;

    if (!session) {
      toast.error("Please log in to create a campaign");
      router.push("/auth/login?callbackUrl=/campaigns/create");
      return;
    }

    const user = session.user as any;
    const userRole = user?.role;
    const isAdmin = user?.isAdmin === true || userRole === "ADMIN";

    if (userRole !== "CREATOR" && !isAdmin) {
      toast.error("Upgrade to a Creator account to create a campaign");
      router.push("/upgrade");
    }
  }, [session, status, router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Checking access...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const user = session.user as any;
  const userRole = user?.role;
  const isAdmin = user?.isAdmin === true || userRole === "ADMIN";

  if (userRole !== "CREATOR" && !isAdmin) {
    return null;
  }

  const formatVNDInput = (value: string) => {
    const numericValue = value.replace(/\D/g, "");
    if (!numericValue) return "";
    return Number(numericValue).toLocaleString("de-DE");
  };

  const handleCategoryChange = (newCategory: MainCategory) => {
    if (formData.starterTags.length > 0) {
      const invalidTags = getInvalidTagsForNewCategory(
        formData.starterTags,
        newCategory
      );

      if (invalidTags.length > 0) {
        setPendingCategory(newCategory);
        setShowCategoryChangeWarning(true);
        return;
      }
    }

    setFormData({
      ...formData,
      mainCategory: newCategory,
    });
  };

  const handleConfirmCategoryChange = () => {
    if (!pendingCategory) return;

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

  const handleSubmit = async (e: React.FormEvent, submitForReview = false) => {
    e.preventDefault();

    const taxonomyValidation = validateTaxonomySelection({
      mainCategory: formData.mainCategory,
      starterTags: formData.starterTags,
    });

    if (!taxonomyValidation.isValid) {
      toast.error(taxonomyValidation.errors[0]);
      return;
    }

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
    const promise = fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    }).then(async (res) => {
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || error.error || "Error creating campaign");
      }
      const campaign = await res.json();
      if (submitForReview) {
        const submitRes = await fetch(`/api/campaigns/${campaign.slug}/submit`, { method: "POST" });
        const submitData = await submitRes.json().catch(() => ({}));
        if (!submitRes.ok) throw new Error(submitData.error || "Draft created, but it could not be submitted for review");
        return { ...campaign, submitted: true };
      }
      return { ...campaign, submitted: false };
    });

    toast.promise(promise, {
      loading: submitForReview ? "Creating and submitting for review..." : "Saving draft...",
      success: (campaign) => {
        const slug = campaign?.slug;
        if (slug) {
          window.location.href = `/campaigns/${slug}`;
        } else {
          router.push("/dashboard/creator");
        }
        return campaign.submitted
          ? "Campaign created and published."
          : "Draft saved. Submit for review when you are ready.";
      },
      error: (err) => err.message || "Error creating campaign",
    });

    promise.finally(() => setLoading(false));
  };

  const invalidTagsForPendingCategory = pendingCategory
    ? getInvalidTagsForNewCategory(formData.starterTags, pendingCategory)
    : [];

  const invalidTagObjects = getTagsByIds(invalidTagsForPendingCategory);

  return (
    <main className="min-h-screen bg-gradient-to-b from-cream via-white to-white">
      <section className="relative overflow-hidden px-6 py-16">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-1/4 top-10 h-72 w-72 rounded-full bg-pgreen/10 blur-3xl" />
          <div className="absolute right-1/4 top-24 h-72 w-72 rounded-full bg-tblue/10 blur-3xl" />
        </div>

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-pgreen/10 text-pgreen shadow-soft">
            <Rocket className="h-9 w-9" />
          </div>

          <h1 className="font-display text-4xl font-black text-dblue md:text-5xl">
            Start a new spark of inspiration
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-gray-600">
            Share your story with the world. We will help you connect with a community and turn the idea into something real.
          </p>

          <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-pgreen/10 px-5 py-2 text-sm font-bold text-pgreen">
            <span className="text-red-500">*</span>
            Fields marked with a star are required
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-6 pb-20">

        <form onSubmit={handleSubmit} className="space-y-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>

          {showCategoryChangeWarning && pendingCategory && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
                <h3 className="text-lg font-bold text-gray-900">
                  Confirm the category change
                </h3>
                <p className="text-sm text-gray-600">
                  You are changing the category from{" "}
                  <span className="font-semibold">{formData.mainCategory}</span> to{" "}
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

          <section className="rounded-3xl border border-pgreen/10 bg-white/90 p-8 shadow-soft backdrop-blur">
            <div className="mb-8 flex items-center gap-4 border-b border-gray-100 pb-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pgreen/10 text-pgreen">
                <AlignLeft className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-dblue">
                  Basic info
                </h2>
                <p className="text-sm text-gray-500">
                  The first details that help the community understand your campaign.
                </p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-dblue">
                    Campaign name <span className="text-red-500">*</span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="text-xs font-medium text-gray-400">Max 60 characters</span>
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
                  className="h-13 w-full rounded-2xl border border-gray-200 bg-white px-4 text-gray-900 placeholder:text-gray-400 transition focus:border-pgreen focus:outline-none focus:ring-4 focus:ring-pgreen/10 text-lg"
                  placeholder="Example: Green energy for a highland village..."
                  value={formData.title}
                  maxLength={60}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <label className="mb-2 block text-sm font-bold text-dblue">
                  Short description (Tagline) <span className="text-red-500">*</span>
                </label>
                <Input
                  required
                  className="h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-gray-900 placeholder:text-gray-400 transition focus:border-pgreen focus:outline-none focus:ring-4 focus:ring-pgreen/10"
                  placeholder="The shortest, most compelling summary of your campaign..."
                  value={formData.tagline}
                  onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                />
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-pgreen/10 bg-white/90 p-8 shadow-soft backdrop-blur">
            <div className="mb-8 flex items-center gap-4 border-b border-gray-100 pb-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pgreen/10 text-pgreen">
                <ImageIcon className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-dblue">
                  Story & Media
                </h2>
                <p className="text-sm text-gray-500">
                  A good story with strong images draws more attention.
                </p>
              </div>
            </div>

            <div className="space-y-8">
              <div className="space-y-2">
                <label className="mb-2 block text-sm font-bold text-dblue">
                  Campaign image <span className="text-red-500">*</span>
                </label>
                <div className="rounded-2xl border-dashed border-pgreen/30 bg-pgreen/5 p-6">
                  <MultipleImageUpload
                    label="Upload image (recommended ratio 16:9)"
                    images={formData.images}
                    onChange={(images) => {
                      setFormData(prev => ({ ...prev, images }));
                    }}
                    mainImage={formData.imageUrl}
                    onMainImageChange={(url) => {
                      setFormData(prev => ({ ...prev, imageUrl: url }));
                    }}
                    maxImages={10}
                  />
                </div>
              </div>

              <LiveLinkField
                value={formData.videoUrl}
                onChange={(videoUrl) => setFormData((prev) => ({ ...prev, videoUrl }))}
              />

              <SharePreview
                title={formData.title}
                description={formData.tagline || formData.description}
                image={formData.imageUrl}
                path="/campaigns/tao-moi"
              />

              <div className="space-y-2">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-sm font-bold text-dblue">
                    Detailed content <span className="text-red-500">*</span>
                  </label>
                  <QuickAiWriter
                    task="campaign"
                    defaultTitle={formData.title}
                    defaultBrief={formData.tagline}
                    onApply={(content) => setFormData((prev) => ({ ...prev, description: content }))}
                    label="AI soạn nội dung"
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
          </section>

          <section className="rounded-3xl border border-pgreen/10 bg-white/90 p-8 shadow-soft backdrop-blur">
            <div className="mb-8 flex items-center gap-4 border-b border-gray-100 pb-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pgreen/10 text-pgreen">
                <Target className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-dblue">
                  Goal & schedule
                </h2>
                <p className="text-sm text-gray-500">
                  Set a realistic goal and a timeframe that fits the campaign.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              <div className="space-y-2">
                <label className="mb-2 block text-sm font-bold text-dblue">
                  Funding goal (₫) <span className="text-red-500">*</span>
                </label>
                <Input
                  required
                  className="h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-gray-900 placeholder:text-gray-400 transition focus:border-pgreen focus:outline-none focus:ring-4 focus:ring-pgreen/10"
                  placeholder="1.000.000"
                  value={displayAmount}
                  onChange={handleAmountChange}
                />
              </div>

              <div className="space-y-2">
                <label className="mb-2 block text-sm font-bold text-dblue">
                  Campaign deadline <span className="text-red-500">*</span>
                </label>
                <DateInput
                  value={formData.endDate}
                  onChange={(endDate) => setFormData({ ...formData, endDate })}
                />
              </div>
            </div>

            <div className="mt-8 space-y-6">
              <CampaignTypePicker
                value={formData.campaignType}
                onChange={(campaignType) => setFormData({ ...formData, campaignType })}
              />
              <FundingModelPicker
                value={formData.fundingModel}
                onChange={(fundingModel) => setFormData({ ...formData, fundingModel })}
              />
            </div>
          </section>

          <section className="rounded-3xl border border-pgreen/10 bg-white/90 p-8 shadow-soft backdrop-blur">
            <div className="mb-8 flex items-center gap-4 border-b border-gray-100 pb-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pgreen/10 text-pgreen">
                <Tags className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-dblue">
                  Campaign category
                </h2>
                <p className="text-sm text-gray-500">
                  Help supporters find your campaign.
                </p>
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
          </section>

          <div className="pt-6 flex flex-col md:flex-row justify-end gap-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-8 py-4 text-base font-bold text-gray-800 shadow-sm transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 w-full md:w-auto"
            >
              {loading ? "Saving..." : "Save draft"}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={(event) => handleSubmit(event, true)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl gradient-green px-8 py-4 text-base font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-green-200 disabled:cursor-not-allowed disabled:opacity-60 w-full md:w-auto"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Submitting for review...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Create and submit <Rocket size={20} className="ml-2" />
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
