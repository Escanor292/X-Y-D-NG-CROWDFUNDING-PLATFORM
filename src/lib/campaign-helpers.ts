/**
 * Campaign Helper Functions
 */

import { CampaignStatus, CompletionState, CampaignType, FundingModel, CampaignListItem } from "@/types/campaign";

export function calculateCompletionState(
  status: CampaignStatus | string,
  startDate: Date | string | null,
  endDate: Date | string | null,
  progressPercent: number
): CompletionState {
  const now = new Date();

  if (status === "PAUSED") return "PAUSED";
  if (status === "DRAFT" || status === "PENDING_REVIEW") return "NOT_STARTED";
  if (status === "CANCELED") return "FAILED";
  if (status === "FAILED") return "FAILED";

  if (startDate) {
    const startDateObj = typeof startDate === "string" ? new Date(startDate) : startDate;
    if (startDateObj > now) return "NOT_STARTED";
  }

  const ended = (() => {
    if (!endDate) return false;
    const endDateObj = typeof endDate === "string" ? new Date(endDate) : endDate;
    return endDateObj < now;
  })();

  if (status === "SUCCESS" || status === "COMPLETED") {
    if (!ended) return progressPercent >= 100 ? "GOAL_REACHED" : "ONGOING";
    return "COMPLETED";
  }

  if (ended) {
    if (progressPercent >= 100) return "COMPLETED";
    return "FAILED";
  }

  if (progressPercent >= 100) return "GOAL_REACHED";
  if (status === "ACTIVE") return "ONGOING";

  return "NOT_STARTED";
}

export function getCompletionStateLabel(state: CompletionState): string {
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

export function getCampaignTypeLabel(type: CampaignType | string): string {
  const labels: Record<string, string> = {
    REWARD: "Get a reward",
    DONATION: "Support",
  };
  return labels[type] || type;
}

export function getFundingModelLabel(model: FundingModel | string | null | undefined): string {
  if (model === "KEEP_IT_ALL") return "Keep-It-All";
  return "All-or-Nothing";
}

export function getStatusLabel(status: CampaignStatus): string {
  const labels: Record<CampaignStatus, string> = {
    DRAFT: "Draft",
    PENDING_REVIEW: "Pending review",
    ACTIVE: "Active",
    PAUSED: "Pause",
    SUCCESS: "Success",
    COMPLETED: "Complete",
    FAILED: "Failed",
    CANCELED: "Canceled",
  };
  return labels[status];
}

export function getCompletionStateColor(state: CompletionState): string {
  const colors: Record<CompletionState, string> = {
    NOT_STARTED: "bg-slate-800 text-white",
    ONGOING: "bg-sky-700 text-white",
    GOAL_REACHED: "bg-teal-700 text-white",
    COMPLETED: "bg-teal-800 text-white",
    FAILED: "bg-rose-700 text-white",
    PAUSED: "bg-amber-600 text-white",
  };
  return colors[state];
}

export function matchesCampaignCode(code: string, query: string): boolean {
  const normalizedCode = code.toLowerCase().replace(/[-\s]/g, "");
  const normalizedQuery = query.toLowerCase().replace(/[-\s]/g, "");
  return normalizedCode.includes(normalizedQuery);
}

export function looksLikeCampaignCode(query: string): boolean {
  const pattern = /^cf[-\s]?\d{0,8}[-\s]?[a-z0-9]{0,5}$/i;
  return pattern.test(query.trim());
}

export function getDaysRemaining(endDate: Date | string | null): number | null {
  if (!endDate) return null;
  const now = new Date();
  const endDateObj = typeof endDate === 'string' ? new Date(endDate) : endDate;
  const diff = endDateObj.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function formatDaysRemaining(endDate: Date | string | null): string {
  const days = getDaysRemaining(endDate);
  if (days === null) return "No deadline";
  if (days < 0) return "Ended";
  if (days === 0) return "Ends today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

export function formatDateVN(date: Date | string | null): string {
  if (!date) return "";
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(dateObj.getTime())) return "";
  const day = dateObj.getDate().toString().padStart(2, '0');
  const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
  const year = dateObj.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatDateVNLong(date: Date | string | null): string {
  if (!date) return "";
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(dateObj.getTime())) return "";
  const day = dateObj.getDate();
  const year = dateObj.getFullYear();
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${months[dateObj.getMonth()]} ${day}, ${year}`;
}

export function formatDateTimeVN(date: Date | string | null): string {
  if (!date) return "";
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(dateObj.getTime())) return "";
  const day = dateObj.getDate().toString().padStart(2, '0');
  const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
  const year = dateObj.getFullYear();
  const hours = dateObj.getHours().toString().padStart(2, '0');
  const minutes = dateObj.getMinutes().toString().padStart(2, '0');
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

export function asStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  }
  if (typeof value !== "string") return [];
  const trimmed = value.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
      }
    } catch {
      return [];
    }
  }
  return trimmed.split(",").map((item) => item.trim()).filter(Boolean);
}

/** Fields a campaign card needs. Leaves out longDescription, images, and video. */
export const campaignCardSelect = {
  id: true,
  campaignCode: true,
  slug: true,
  title: true,
  description: true,
  imageUrl: true,
  creatorId: true,
  category: true,
  tags: true,
  type: true,
  fundingModel: true,
  goalAmount: true,
  currentAmount: true,
  createdAt: true,
  updatedAt: true,
  startDate: true,
  endDate: true,
  status: true,
  isFeatured: true,
} as const;

/** Plain excerpt for list cards so a TipTap document is not sent to the browser. */
export function campaignExcerpt(description: string | null | undefined, max = 220): string {
  if (!description) return "";
  let text = description;
  try {
    const parsed = JSON.parse(description) as { type?: string; content?: unknown[] };
    if (parsed?.type === "doc" && Array.isArray(parsed.content)) {
      const parts: string[] = [];
      const walk = (node: unknown) => {
        if (!node || parts.join("").length >= max) return;
        if (typeof node === "object" && node) {
          const record = node as { text?: unknown; content?: unknown };
          if (typeof record.text === "string") parts.push(record.text);
          if (Array.isArray(record.content)) record.content.forEach(walk);
        }
      };
      parsed.content.forEach(walk);
      text = parts.join(" ");
    }
  } catch {
    text = description.replace(/<[^>]+>/g, " ");
  }
  text = text.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}

/** Match one JSON-array tag exactly, so "herb" does not hit "fresh herbs". */
export function jsonTagContains(tag: string): string {
  const safe = tag.replace(/["%_\[\]]/g, "").trim();
  return `"${safe}"`;
}

export function toCampaignListItem(campaign: {
  id: string;
  campaignCode: string;
  slug: string;
  title: string;
  description: string;
  imageUrl: string | null;
  creatorId: string;
  category: string;
  tags: unknown;
  type: string;
  fundingModel: string;
  goalAmount: unknown;
  currentAmount: unknown;
  createdAt: Date | string;
  updatedAt: Date | string;
  startDate: Date | string | null;
  endDate: Date | string | null;
  status: string;
  isFeatured: boolean;
  users?: {
    name?: string | null;
    displayName?: string | null;
    avatar?: string | null;
    status?: string | null;
  } | null;
  _count?: { pledges?: number; campaign_followers?: number } | null;
}): CampaignListItem {
  const goalAmount = Number(campaign.goalAmount);
  const currentAmount = Number(campaign.currentAmount);
  const progressPercent = goalAmount > 0 ? Math.round((currentAmount / goalAmount) * 100) : 0;
  return {
    id: campaign.id,
    campaignCode: campaign.campaignCode,
    slug: campaign.slug,
    title: campaign.title,
    description: campaignExcerpt(campaign.description),
    imageUrl: campaign.imageUrl,
    creatorId: campaign.creatorId,
    creatorName: campaign.users?.displayName || campaign.users?.name || "Creator",
    creatorAvatar: campaign.users?.avatar || null,
    creatorIsPro: campaign.users?.status === "PRO",
    category: campaign.category,
    tags: asStringList(campaign.tags),
    campaignType: campaign.type as CampaignType,
    fundingModel: campaign.fundingModel as FundingModel,
    goalAmount,
    currentAmount,
    progressPercent,
    totalBackers: campaign._count?.pledges || 0,
    totalFollowers: campaign._count?.campaign_followers || 0,
    totalViews: 0,
    ratingAverage: 0,
    ratingCount: 0,
    createdAt: campaign.createdAt,
    updatedAt: campaign.updatedAt,
    startDate: campaign.startDate,
    endDate: campaign.endDate,
    status: campaign.status as CampaignStatus,
    completionState: calculateCompletionState(
      campaign.status,
      campaign.startDate,
      campaign.endDate,
      progressPercent,
    ),
    isFeatured: campaign.isFeatured,
  };
}
