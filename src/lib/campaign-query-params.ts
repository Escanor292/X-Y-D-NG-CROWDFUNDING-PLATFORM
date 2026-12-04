/**
 * Query Params Helpers for Campaign Filters
 */

import { CampaignFilters, SortOption, CampaignStatus, CampaignType, CompletionState, FundingModel } from "@/types/campaign";
import { getCampaignTypeLabel, getStatusLabel } from "@/lib/campaign-helpers";
import { getFundingModelLabel } from "@/lib/funding-model";
import { getTagLabel } from "@/lib/taxonomy-helpers";

/**
 * Parse query params from URL to CampaignFilters
 */
export function parseCampaignFilters(searchParams: URLSearchParams): CampaignFilters {
  const filters: CampaignFilters = {};

  const q = searchParams.get("q");
  if (q) filters.q = q.trim();

  const sort = searchParams.get("sort") as SortOption;
  if (sort && isValidSortOption(sort)) filters.sort = sort;

  const category = searchParams.get("category");
  if (category) filters.category = category;

  const campaignType = searchParams.get("campaignType") as CampaignType;
  if (campaignType && isValidCampaignType(campaignType)) {
    filters.campaignType = campaignType;
  }

  const fundingModel = searchParams.get("fundingModel") as FundingModel;
  if (fundingModel && isValidFundingModel(fundingModel)) {
    filters.fundingModel = fundingModel;
  }

  const tagsParam = searchParams.getAll("tags");
  const tags = tagsParam
    .flatMap((value) => value.split(","))
    .map((tag) => tag.trim())
    .filter(Boolean);
  if (tags.length > 0) filters.tags = Array.from(new Set(tags));

  const status = searchParams.get("status") as CampaignStatus;
  if (status && isValidStatus(status)) filters.status = status;

  const completionState = searchParams.get("completionState") as CompletionState;
  if (completionState && isValidCompletionState(completionState)) {
    filters.completionState = completionState;
  }

  const ratingMin = searchParams.get("ratingMin");
  if (ratingMin) {
    const rating = parseInt(ratingMin, 10);
    if (!isNaN(rating) && rating >= 1 && rating <= 5) {
      filters.ratingMin = rating;
    }
  }

  const createdWithin = searchParams.get("createdWithin");
  if (createdWithin && isValidTimeRange(createdWithin)) {
    filters.createdWithin = createdWithin;
  }

  const progressMin = searchParams.get("progressMin");
  if (progressMin) {
    const progress = parseInt(progressMin, 10);
    if (!isNaN(progress) && progress >= 0 && progress <= 100) {
      filters.progressMin = progress;
    }
  }

  const progressMax = searchParams.get("progressMax");
  if (progressMax) {
    const progress = parseInt(progressMax, 10);
    if (!isNaN(progress) && progress >= 0 && progress <= 100) {
      filters.progressMax = progress;
    }
  }

  const isFeatured = searchParams.get("isFeatured");
  if (isFeatured === "true") filters.isFeatured = true;

  const page = searchParams.get("page");
  if (page) {
    const pageNum = parseInt(page, 10);
    if (!isNaN(pageNum) && pageNum > 0) filters.page = pageNum;
  }

  const limit = searchParams.get("limit");
  if (limit) {
    const limitNum = parseInt(limit, 10);
    if (!isNaN(limitNum) && limitNum > 0 && limitNum <= 100) {
      filters.limit = limitNum;
    }
  }

  return filters;
}

/**
 * Convert CampaignFilters to URL search params
 */
export function filtersToSearchParams(filters: CampaignFilters): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.q) params.set("q", filters.q);
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.category) params.set("category", filters.category);
  if (filters.campaignType) params.set("campaignType", filters.campaignType);
  if (filters.fundingModel) params.set("fundingModel", filters.fundingModel);
  if (filters.tags?.length) {
    for (const tag of filters.tags) params.append("tags", tag);
  }
  if (filters.status) params.set("status", filters.status);
  if (filters.completionState) params.set("completionState", filters.completionState);
  if (filters.ratingMin) params.set("ratingMin", filters.ratingMin.toString());
  if (filters.createdWithin) params.set("createdWithin", filters.createdWithin);
  if (filters.progressMin !== undefined) params.set("progressMin", filters.progressMin.toString());
  if (filters.progressMax !== undefined) params.set("progressMax", filters.progressMax.toString());
  if (filters.isFeatured) params.set("isFeatured", "true");
  if (filters.page && filters.page > 1) params.set("page", filters.page.toString());
  if (filters.limit) params.set("limit", filters.limit.toString());

  return params;
}

function isValidSortOption(value: string): value is SortOption {
  const validOptions: SortOption[] = [
    "newest", "oldest", "most_viewed", "top_rated",
    "most_backed", "highest_progress", "ending_soon", "recently_updated"
  ];
  return validOptions.includes(value as SortOption);
}

function isValidCampaignType(value: string): value is CampaignType {
  return value === "REWARD" || value === "DONATION";
}

function isValidFundingModel(value: string): value is FundingModel {
  return value === "ALL_OR_NOTHING" || value === "KEEP_IT_ALL";
}

function isValidStatus(value: string): value is CampaignStatus {
  const validStatuses: CampaignStatus[] = [
    "DRAFT", "PENDING_REVIEW", "ACTIVE", "PAUSED", "SUCCESS", "COMPLETED", "FAILED", "CANCELED"
  ];
  return validStatuses.includes(value as CampaignStatus);
}

function isValidCompletionState(value: string): value is CompletionState {
  const validStates: CompletionState[] = [
    "NOT_STARTED", "ONGOING", "GOAL_REACHED", "COMPLETED", "FAILED", "PAUSED"
  ];
  return validStates.includes(value as CompletionState);
}

function isValidTimeRange(value: string): boolean {
  return ["7d", "30d", "90d", "365d"].includes(value);
}

export function getFilterLabel(key: keyof CampaignFilters, value: any): string {
  switch (key) {
    case "sort":
      return getSortLabel(value);
    case "category":
      return value;
    case "campaignType":
      return getCampaignTypeLabel(value);
    case "fundingModel":
      return getFundingModelLabel(value);
    case "tags":
      return Array.isArray(value) ? value.map((tag) => getTagLabel(String(tag))).join(", ") : getTagLabel(String(value));
    case "status":
      return getStatusLabel(value);
    case "completionState":
      return getCompletionStateLabel(value);
    case "ratingMin":
      return `${value}+ stars`;
    case "createdWithin":
      return getTimeRangeLabel(value);
    case "progressMin":
      return `Progress ≥ ${value}%`;
    case "progressMax":
      return `Progress ≤ ${value}%`;
    case "isFeatured":
      return "Featured";
    default:
      return String(value);
  }
}

function getSortLabel(sort: SortOption): string {
  const labels: Record<SortOption, string> = {
    newest: "Newest",
    oldest: "Oldest",
    most_viewed: "Most viewed",
    top_rated: "Top rated",
    most_backed: "Most supporters",
    highest_progress: "High progress",
    ending_soon: "Ending soon",
    recently_updated: "Recently updated",
  };
  return labels[sort];
}

function getCompletionStateLabel(state: CompletionState): string {
  const labels: Record<CompletionState, string> = {
    NOT_STARTED: "Not started",
    ONGOING: "Fundraising",
    GOAL_REACHED: "Goal reached",
    COMPLETED: "Completed",
    FAILED: "Ended",
    PAUSED: "Pause",
  };
  return labels[state];
}

function getTimeRangeLabel(range: string): string {
  const labels: Record<string, string> = {
    "7d": "Past 7 days",
    "30d": "Past 30 days",
    "90d": "Past 3 months",
    "365d": "Past year",
  };
  return labels[range] || range;
}
