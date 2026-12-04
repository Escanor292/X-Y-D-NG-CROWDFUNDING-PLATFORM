/**
 * Campaign Filtering and Sorting Logic
 */

import { CampaignFilters, CampaignListItem, SortOption } from "@/types/campaign";
import { looksLikeCampaignCode, matchesCampaignCode } from "./campaign-helpers";

/**
 * Apply all filters to campaign list
 */
export function applyCampaignFilters(
  projects: CampaignListItem[],
  filters: CampaignFilters
): CampaignListItem[] {
  let filtered = [...projects];

  // Search filter
  if (filters.q) {
    const query = filters.q.trim().toLowerCase();
    const isCodeSearch = looksLikeCampaignCode(query);

    filtered = filtered.filter((project) => {
      // Prioritize campaign code match
      if (isCodeSearch && matchesCampaignCode(project.campaignCode, query)) {
        return true;
      }

      // Search in title
      if (project.title.toLowerCase().includes(query)) {
        return true;
      }

      // Search in description
      if (project.description.toLowerCase().includes(query)) {
        return true;
      }

      // Fallback: also check campaign code for non-code-like queries
      if (matchesCampaignCode(project.campaignCode, query)) {
        return true;
      }

      return false;
    });
  }

  // Category filter
  if (filters.category) {
    filtered = filtered.filter((p) => p.category === filters.category);
  }

  // Campaign type filter
  if (filters.campaignType) {
    filtered = filtered.filter((p) => p.campaignType === filters.campaignType);
  }

  if (filters.fundingModel) {
    filtered = filtered.filter((p) => p.fundingModel === filters.fundingModel);
  }

  if (filters.tags?.length) {
    filtered = filtered.filter((p) => filters.tags!.some((tag) => p.tags.includes(tag)));
  }

  // Status filter
  if (filters.status) {
    filtered = filtered.filter((p) => p.status === filters.status);
  }

  // Completion state filter
  if (filters.completionState) {
    filtered = filtered.filter((p) => p.completionState === filters.completionState);
  }

  // Rating filter
  if (filters.ratingMin) {
    filtered = filtered.filter((p) => p.ratingAverage >= filters.ratingMin!);
  }

  // Created within filter
  if (filters.createdWithin) {
    const cutoffDate = getDateFromTimeRange(filters.createdWithin);
    if (cutoffDate) {
      filtered = filtered.filter((p) => {
        const createdAt = typeof p.createdAt === 'string' ? new Date(p.createdAt) : p.createdAt;
        return createdAt >= cutoffDate;
      });
    }
  }

  // Progress range filter
  if (filters.progressMin !== undefined) {
    filtered = filtered.filter((p) => p.progressPercent >= filters.progressMin!);
  }
  if (filters.progressMax !== undefined) {
    filtered = filtered.filter((p) => p.progressPercent <= filters.progressMax!);
  }

  // Featured filter
  if (filters.isFeatured) {
    filtered = filtered.filter((p) => p.isFeatured);
  }

  // Apply sorting
  if (filters.sort) {
    filtered = sortCampaigns(filtered, filters.sort);
  } else {
    // Default sort: newest
    filtered = sortCampaigns(filtered, "newest");
  }

  return filtered;
}

/**
 * Sort projects based on sort option
 */
export function sortCampaigns(
  projects: CampaignListItem[],
  sort: SortOption
): CampaignListItem[] {
  const sorted = [...projects];

  switch (sort) {
    case "newest":
      return sorted.sort((a, b) => {
        const aDate = typeof a.createdAt === 'string' ? new Date(a.createdAt) : a.createdAt;
        const bDate = typeof b.createdAt === 'string' ? new Date(b.createdAt) : b.createdAt;
        return bDate.getTime() - aDate.getTime();
      });

    case "oldest":
      return sorted.sort((a, b) => {
        const aDate = typeof a.createdAt === 'string' ? new Date(a.createdAt) : a.createdAt;
        const bDate = typeof b.createdAt === 'string' ? new Date(b.createdAt) : b.createdAt;
        return aDate.getTime() - bDate.getTime();
      });

    case "most_viewed":
      return sorted.sort((a, b) => b.totalViews - a.totalViews);

    case "top_rated":
      return sorted.sort((a, b) => {
        // Sort by rating average first
        if (b.ratingAverage !== a.ratingAverage) {
          return b.ratingAverage - a.ratingAverage;
        }
        // Tie-break by rating count
        return b.ratingCount - a.ratingCount;
      });

    case "most_backed":
      return sorted.sort((a, b) => b.totalBackers - a.totalBackers);

    case "highest_progress":
      return sorted.sort((a, b) => b.progressPercent - a.progressPercent);

    case "ending_soon":
      return sorted.sort((a, b) => {
        // Only consider active campaigns
        const aActive = a.status === "ACTIVE" && a.endDate;
        const bActive = b.status === "ACTIVE" && b.endDate;

        if (!aActive && !bActive) return 0;
        if (!aActive) return 1;
        if (!bActive) return -1;

        const aEndDate = typeof a.endDate === 'string' ? new Date(a.endDate) : a.endDate!;
        const bEndDate = typeof b.endDate === 'string' ? new Date(b.endDate) : b.endDate!;
        return aEndDate.getTime() - bEndDate.getTime();
      });

    case "recently_updated":
      return sorted.sort((a, b) => {
        const aDate = typeof a.updatedAt === 'string' ? new Date(a.updatedAt) : a.updatedAt;
        const bDate = typeof b.updatedAt === 'string' ? new Date(b.updatedAt) : b.updatedAt;
        return bDate.getTime() - aDate.getTime();
      });

    default:
      return sorted;
  }
}

/**
 * Paginate results
 */
export function paginateCampaigns(
  projects: CampaignListItem[],
  page: number = 1,
  limit: number = 12
): { items: CampaignListItem[]; total: number; totalPages: number } {
  const total = projects.length;
  const totalPages = Math.ceil(total / limit);
  const start = (page - 1) * limit;
  const end = start + limit;
  const items = projects.slice(start, end);

  return { items, total, totalPages };
}

/**
 * Helper: Get date from time range string
 */
function getDateFromTimeRange(range: string): Date | null {
  const now = new Date();

  switch (range) {
    case "7d":
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    case "30d":
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    case "90d":
      return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    case "365d":
      return new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    default:
      return null;
  }
}

/**
 * Get active filters for display
 */
export function getActiveFilters(filters: CampaignFilters): Array<{
  key: keyof CampaignFilters;
  value: any;
  label: string;
}> {
  const active: Array<{ key: keyof CampaignFilters; value: any; label: string }> = [];

  // Don't include q, page, limit, sort in active filters chips
  const excludeKeys: (keyof CampaignFilters)[] = ["q", "page", "limit", "sort"];

  (Object.keys(filters) as Array<keyof CampaignFilters>).forEach((key) => {
    if (excludeKeys.includes(key)) return;

    const value = filters[key];
    if (value !== undefined && value !== null) {
      active.push({
        key,
        value,
        label: getFilterDisplayLabel(key, value),
      });
    }
  });

  return active;
}

/**
 * Get display label for filter
 */
function getFilterDisplayLabel(key: keyof CampaignFilters, value: any): string {
  switch (key) {
    case "category":
      return value;
    case "campaignType":
      return getCampaignTypeLabel(value);
    case "fundingModel":
      return value === "KEEP_IT_ALL" ? "Keep-It-All" : "All-or-Nothing";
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

function getCampaignTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    REWARD: "Get a reward",
    DONATION: "Support",
  };
  return labels[type] || type;
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    DRAFT: "Draft",
    PENDING_REVIEW: "Pending review",
    ACTIVE: "Active",
    PAUSED: "Pause",
    SUCCESS: "Success",
    COMPLETED: "Complete",
    FAILED: "Failed",
    CANCELED: "Canceled",
  };
  return labels[status] || status;
}

function getCompletionStateLabel(state: string): string {
  const labels: Record<string, string> = {
    NOT_STARTED: "Not started",
    ONGOING: "Fundraising",
    GOAL_REACHED: "Goal reached",
    COMPLETED: "Completed",
    FAILED: "Ended",
    PAUSED: "Pause",
  };
  return labels[state] || state;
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
