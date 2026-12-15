"use client";

import Link from "next/link";
import Image from "next/image";
import { memo, useState, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { CampaignListItem } from "@/types/campaign";
import { Tag, Layers, Eye, Star } from "lucide-react";
import StylizedHeart from "@/components/shared/StylizedHeart";
import { asStringList, getDaysRemaining } from "@/lib/campaign-helpers";
import { getTagLabel } from "@/lib/taxonomy-helpers";
import { formatCount } from "@/lib/format-helpers";
import {
  getCreatorProfileUrl,
  getTagFilterUrl,
  getCategoryFilterUrl,
  getCampaignTypeFilterUrl,
  getFundingModelFilterUrl,
} from "@/lib/url-helpers";
import { trackEvent } from "@/lib/analytics";
import CatalogLabel from "@/i18n/CatalogLabel";
import UgcText from "@/i18n/UgcText";
import { useI18n } from "@/i18n";

function cardRaised(value: number, locale: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "0";
  const abs = Math.abs(amount);
  if (abs >= 1_000_000) {
    const unit = abs >= 1_000_000_000 ? 1_000_000_000 : 1_000_000;
    const n = abs / unit;
    const digits = n >= 100 ? 0 : 1;
    const text = n.toFixed(digits).replace(/\.0$/, "").replace(".", locale === "en" ? "." : ",");
    const suffix = unit === 1_000_000_000
      ? (locale === "en" ? "B ₫" : " tỷ")
      : (locale === "en" ? "M ₫" : " triệu");
    return `${amount < 0 ? "-" : ""}${text}${suffix}`;
  }
  return new Intl.NumberFormat(locale === "en" ? "en-US" : "vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);
}

function cardProgressTone(percent: number) {
  if (percent >= 100) return { text: "text-emerald-700", bar: "from-emerald-500 via-lime-500 to-amber-400" };
  if (percent >= 66) return { text: "text-emerald-700", bar: "from-emerald-500 via-green-500 to-lime-400" };
  if (percent >= 33) return { text: "text-green-600", bar: "from-emerald-400 via-green-500 to-lime-500" };
  return { text: "text-emerald-600", bar: "from-emerald-400 via-green-500 to-emerald-600" };
}

interface CampaignCardProps {
  project: CampaignListItem;
}

function OneLineRow({ children }: { children: ReactNode }) {
  return <div className="mb-3 flex flex-wrap items-center gap-1.5">{children}</div>;
}

const chipClass =
  "inline-flex max-w-full shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-[0.625rem] font-bold uppercase tracking-wide";

function visibleHashtags(tags: unknown, title: string) {
  const list = asStringList(tags);
  const seeded = list.some((tag) => tag.toLowerCase() === "fixture") || title.includes("[FIXTURE");
  if (seeded) return [];
  return list.filter((tag) => tag.toLowerCase() !== "fixture");
}

function extractTextFromDescription(description: string): string {
  if (!description) return "";
  try {
    const parsed = JSON.parse(description);
    if (parsed?.type === "doc" && Array.isArray(parsed.content)) {
      const firstPara = parsed.content.find(
        (node: any) => node.type === "paragraph" && node.content?.length > 0
      );
      if (firstPara) {
        return firstPara.content.map((n: any) => n.text || "").join("");
      }
      return "";
    }
  } catch {
    // Not JSON
  }
  return description;
}

const STATE_BADGE: Record<string, string> = {
  NOT_STARTED: "bg-[#1e293b] text-white shadow-md",
  ONGOING: "bg-[#0b6b4f] text-white shadow-md",
  GOAL_REACHED: "bg-[#0f766e] text-white shadow-md",
  COMPLETED: "bg-[#115e59] text-white shadow-md",
  FAILED: "bg-[#be123c] text-white shadow-md",
  PAUSED: "bg-[#b45309] text-white shadow-md",
};
const STATE_EN: Record<string, string> = {
  NOT_STARTED: "Not started",
  ONGOING: "Fundraising",
  GOAL_REACHED: "Goal reached",
  COMPLETED: "Completed",
  FAILED: "Ended",
  PAUSED: "Paused",
};
const STATE_VI: Record<string, string> = {
  NOT_STARTED: "Not started",
  ONGOING: "Fundraising",
  GOAL_REACHED: "Goal reached",
  COMPLETED: "Completed",
  FAILED: "Ended",
  PAUSED: "Pause",
};

export const CampaignCard = memo(function CampaignCard({ project }: CampaignCardProps) {
  const { t, locale } = useI18n();
  const tags = asStringList(project.tags);
  const { data: session } = useSession();
  const router = useRouter();

  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(project.totalFollowers ?? 0);
  const [isFollowLoading, setIsFollowLoading] = useState(false);

  useEffect(() => {
    setFollowersCount(project.totalFollowers ?? 0);
  }, [project.totalFollowers]);

  useEffect(() => {
    if (!session?.user || !project.slug) return;
    let isMounted = true;
    fetch(`/api/campaigns/${project.slug}/follow`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isMounted && data) {
          if (typeof data.isFollowing === "boolean") {
            setIsFollowing(data.isFollowing);
          }
          if (typeof data.followersCount === "number") {
            setFollowersCount(data.followersCount);
          }
        }
      })
      .catch(() => { });
    return () => {
      isMounted = false;
    };
  }, [project.slug, session?.user]);

  const preview = extractTextFromDescription(project.description);
  const days = getDaysRemaining(project.endDate);
  const daysLabel =
    days === null
      ? locale === "en" ? "No deadline" : "No deadline"
      : days < 0
        ? t("home.ended")
        : days === 0
          ? locale === "en" ? "Ends today" : "Ends today"
          : t("home.daysLeft", { n: days });

  const handleCreatorClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.stopPropagation();
    trackEvent('creator_click', { creatorId: project.creatorId, campaignId: project.id });
  };

  const handleTagClick = (e: React.MouseEvent<HTMLAnchorElement>, tag: string) => {
    e.stopPropagation();
    trackEvent('tag_click', { tagId: tag, campaignId: project.id });
  };

  const handleCategoryClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.stopPropagation();
    trackEvent('category_click', { category: project.category, campaignId: project.id });
  };

  const handleTypeClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.stopPropagation();
    trackEvent('type_click', { type: project.campaignType, campaignId: project.id });
  };

  const handleFundingClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.stopPropagation();
    trackEvent('funding_click', { fundingModel: project.fundingModel, campaignId: project.id });
  };

  const handleFollowToggle = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!session?.user) {
      toast.error(
        locale === "vi"
          ? "Please log in to follow this campaign"
          : "Please log in to follow this campaign"
      );
      const redirectUrl = typeof window !== "undefined" ? window.location.pathname : `/campaigns/${project.slug}`;
      router.push(`/auth/login?callbackUrl=${encodeURIComponent(redirectUrl)}`);
      return;
    }

    if (isFollowLoading) return;

    const prevFollowing = isFollowing;
    const prevCount = followersCount;
    const nextFollowing = !prevFollowing;
    const nextCount = Math.max(0, prevCount + (nextFollowing ? 1 : -1));

    setIsFollowing(nextFollowing);
    setFollowersCount(nextCount);
    setIsFollowLoading(true);

    trackEvent('campaign_card_follow', {
      campaignId: project.id,
      slug: project.slug,
      isFollowing: nextFollowing,
    });

    try {
      const res = await fetch(`/api/campaigns/${project.slug}/follow`, {
        method: nextFollowing ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: nextFollowing ? JSON.stringify({}) : undefined,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || (locale === "vi" ? "Something went wrong" : "An error occurred"));
      }

      toast.success(
        data.message ||
        (nextFollowing
          ? (locale === "vi" ? "Added to your favorites" : "Added to favorites")
          : (locale === "vi" ? "Removed from favorites" : "Removed from favorites"))
      );
    } catch (err: any) {
      setIsFollowing(prevFollowing);
      setFollowersCount(prevCount);
      toast.error(err.message || (locale === "vi" ? "Something went wrong while processing" : "An error occurred"));
    } finally {
      setIsFollowLoading(false);
    }
  };

  const handleCardClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('a, button, input, textarea, select')) {
      return;
    }
    router.push(`/campaigns/${project.slug}`);
  };

  return (
    <article
      itemScope
      itemType="https://schema.org/FundraiserCampaign"
      onClick={handleCardClick}
      className="group h-full flex flex-col bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer"
      aria-label={`Campaign: ${project.title}`}
    >
      <meta itemProp="name" content={project.title} />
      <meta itemProp="description" content={preview || project.title} />
      {project.imageUrl && <meta itemProp="image" content={project.imageUrl} />}

      <div className="relative h-[180px] overflow-hidden bg-gray-100 sm:h-[200px] lg:h-[220px]">
        <Link
          href={`/campaigns/${project.slug}`}
          className="relative block w-full h-full"
          aria-hidden
          tabIndex={-1}
        >
          {project.imageUrl ? (
            <Image
              src={project.imageUrl}
              alt={`Campaign image: ${project.title}`}
              fill
              sizes="(max-width: 639px) 84vw, (max-width: 1023px) 50vw, 33vw"
              className="object-cover group-hover:scale-110 transition-transform duration-500"
              priority={false}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-200 text-gray-400">
              <Tag size={48} />
            </div>
          )}
        </Link>

        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          <span
            className={`px-2.5 py-1 rounded-lg text-[0.625rem] font-black uppercase tracking-wider ${
              project.completionState === "ONGOING"
                ? "shadow-md"
                : STATE_BADGE[project.completionState] || "bg-[#1e293b] text-white shadow-md"
            }`}
            style={
              project.completionState === "ONGOING"
                ? {
                    backgroundColor: "var(--app-primary, #0b6b4f)",
                    color: "var(--app-primary-foreground, #ffffff)",
                  }
                : undefined
            }
          >
            {(locale === "en" ? STATE_EN : STATE_VI)[project.completionState] || project.completionState}
          </span>
          {project.isFeatured && (
            <span
              className="px-2 py-1 rounded-lg text-[0.625rem] font-black uppercase tracking-wider shadow-sm"
              style={{
                backgroundColor: "var(--app-accent, #d97706)",
                color: "var(--app-primary-foreground, #ffffff)",
              }}
            >
              {t("catalog.featured")}
            </span>
          )}
        </div>
        <div className="absolute top-3 right-3">
          <span
            className="px-2 py-1 rounded-lg text-[0.625rem] font-mono font-bold bg-black/70 text-white backdrop-blur"
            title={project.campaignCode}
          >
            {project.campaignCode.length > 10
              ? `${project.campaignCode.substring(0, 6)}...${project.campaignCode.slice(-4)}`
              : project.campaignCode}
          </span>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col p-5 sm:p-6">
        <OneLineRow>
          <Link
            href={getCategoryFilterUrl(project.category)}
            onClick={handleCategoryClick}
            aria-label={`Filter campaigns by category: ${project.category}`}
            className={`${chipClass} bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100 transition-colors cursor-pointer`}
          >
            <Tag size={10} className="shrink-0" />
            <span className="truncate"><CatalogLabel kind="category" value={project.category} /></span>
          </Link>
          <Link
            href={getCampaignTypeFilterUrl(project.campaignType)}
            onClick={handleTypeClick}
            aria-label={`Filter campaigns by type: ${project.campaignType}`}
            className={`${chipClass} cursor-pointer hover:opacity-90 ${project.campaignType === "REWARD"
                ? "bg-teal-50 text-teal-800 border-teal-200"
                : "bg-orange-50 text-orange-800 border-orange-200"
              }`}
          >
            <Layers size={10} className="shrink-0" />
            <span className="truncate"><CatalogLabel kind="type" value={project.campaignType} /></span>
          </Link>
          <Link
            href={getFundingModelFilterUrl(project.fundingModel)}
            onClick={handleFundingClick}
            aria-label={`Filter campaigns by funding model: ${project.fundingModel}`}
            className={`${chipClass} bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200 transition-colors cursor-pointer`}
          >
            <span className="truncate"><CatalogLabel kind="funding" value={project.fundingModel} /></span>
          </Link>
        </OneLineRow>

        {visibleHashtags(tags, project.title).length > 0 && (
          <OneLineRow>
            {visibleHashtags(tags, project.title).map((tag) => (
              <Link
                key={tag}
                href={getTagFilterUrl(tag)}
                onClick={(e) => handleTagClick(e, tag)}
                aria-label={`Lọc chiến dịch theo thẻ: ${getTagLabel(tag)}`}
                className="shrink-0 whitespace-nowrap max-w-[8rem] truncate px-2 py-0.5 rounded-md bg-gray-50 text-[0.625rem] font-semibold text-gray-500 hover:bg-gray-100 transition-colors"
              >
                #{getTagLabel(tag)}
              </Link>
            ))}
          </OneLineRow>
        )}

        <Link
          href={`/campaigns/${project.slug}`}
          className="block group/title focus:outline-none"
        >
          <UgcText
            as="h3"
            text={project.title}
            title
            className="font-display font-bold text-lg text-dblue line-clamp-2 min-h-[2.75rem] overflow-hidden break-words group-hover/title:text-pgreen group-hover:text-pgreen transition-colors leading-tight"
          />
        </Link>
        <UgcText
          as="p"
          text={preview || (locale === "en" ? "Description coming soon." : "Campaign description is being updated.")}
          className="text-sm text-gray-600 line-clamp-2 min-h-[2.5rem] overflow-hidden leading-relaxed mt-2"
        />

        {(project.ratingAverage > 0 || project.totalViews > 0) && (
          <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
            {project.ratingAverage > 0 && (
              <div className="flex items-center gap-1">
                <Star size={14} className="fill-yellow-400 text-yellow-400" />
                <span className="font-semibold text-gray-700">{project.ratingAverage.toFixed(1)}</span>
                {project.ratingCount > 0 && (
                  <span className="text-gray-400">({project.ratingCount})</span>
                )}
              </div>
            )}
            {project.totalViews > 0 && (
              <div className="flex items-center gap-1">
                <Eye size={14} className="text-gray-400" />
                <span>{project.totalViews >= 1000 ? `${(project.totalViews / 1000).toFixed(1)}k` : project.totalViews}</span>
              </div>
            )}
          </div>
        )}

        <div className="mt-4">
          {(() => {
            const goal = Number(project.goalAmount);
            const raised = Number(project.currentAmount);
            const raw = goal > 0 ? (raised / goal) * 100 : 0;
            const width = Math.min(100, Math.max(0, raw));
            const tone = cardProgressTone(raw);
            const percentLabel = raw >= 1000 ? `${(raw / 1000).toFixed(1)}K%` : `${raw.toFixed(0)}%`;
            return (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-bold text-slate-700" title={cardRaised(raised, locale)}>{cardRaised(raised, locale)}</div>
                  <div className={`text-sm font-black ${tone.text}`}>{percentLabel}</div>
                </div>
                <div data-testid="progress-bar" className="relative h-2 w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                  <div className={`h-full rounded-full bg-gradient-to-r ${tone.bar}`} style={{ width: `${width}%` }} />
                </div>
              </div>
            );
          })()}
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span className="font-medium">{locale === "en" ? `${project.totalBackers} backers` : `${project.totalBackers} người ủng hộ`}</span>
            {project.endDate && <span className="font-medium">{daysLabel}</span>}
          </div>

          <div className="flex items-center justify-between gap-2 pt-4 border-t border-gray-100 mt-4">
            {project.creatorId ? (
              <Link
                href={getCreatorProfileUrl(project.creatorId)}
                onClick={handleCreatorClick}
                aria-label={`View profile of ${project.creatorName}`}
                className="flex items-center gap-2 hover:text-pgreen transition-colors min-w-0"
              >
                {project.creatorAvatar ? (
                  <Image
                    src={project.creatorAvatar}
                    alt={`${project.creatorName} avatar`}
                    width={24}
                    height={24}
                    className="h-6 w-6 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600 shrink-0">
                    {project.creatorName.charAt(0)}
                  </div>
                )}
                <span className="text-xs text-dblue font-medium truncate max-w-[120px] sm:max-w-[140px]">
                  {project.creatorName}
                  {project.creatorIsPro && <span className="ml-1 text-pgreen">✓</span>}
                </span>
              </Link>
            ) : (
              <div className="flex items-center gap-2 min-w-0">
                {project.creatorAvatar ? (
                  <Image
                    src={project.creatorAvatar}
                    alt={`${project.creatorName} avatar`}
                    width={24}
                    height={24}
                    className="h-6 w-6 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600 shrink-0">
                    {project.creatorName.charAt(0)}
                  </div>
                )}
                <span className="text-xs text-dblue font-medium truncate max-w-[120px] sm:max-w-[140px]">
                  {project.creatorName}
                  {project.creatorIsPro && <span className="ml-1 text-pgreen">✓</span>}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleFollowToggle}
              disabled={isFollowLoading}
              aria-label={
                isFollowing
                  ? (locale === "vi" ? `Bỏ theo dõi chiến dịch: ${project.title}` : `Unfollow campaign: ${project.title}`)
                  : (locale === "vi" ? `Theo dõi chiến dịch: ${project.title}` : `Follow campaign: ${project.title}`)
              }
              title={
                isFollowing
                  ? (locale === "vi" ? "Bỏ theo dõi" : "Unfollow")
                  : (locale === "vi" ? "Theo dõi" : "Follow")
              }
              className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-red-500 transition-colors shrink-0 group/follow"
            >
              <StylizedHeart
                filled={isFollowing}
                className="w-4 h-4 transition-all duration-200 group-hover/follow:scale-110"
              />
              <span className="font-semibold text-gray-700 group-hover/follow:text-red-600">
                {formatCount(followersCount)}
              </span>
              <span className="hidden text-gray-400 sm:inline">
                {locale === "vi" ? "người theo dõi" : "followers"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
});
