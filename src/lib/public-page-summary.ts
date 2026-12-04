import { pickAssistantText, type AssistantLocale } from "@/lib/assistant-locale";

export type PublicEntityType = "campaign" | "product" | "blog" | "project" | "profile";

export type PublicPageContext = {
  type: PublicEntityType;
  id: string;
};

export type SupplementalPublicData = {
  updates?: unknown[];
  reviews?: unknown[];
  comments?: unknown[];
};

const summaryWords = /(tóm tắt|tổng hợp|tóm lược|tình hình|thông tin.*trang|trang.*có gì|toàn bộ thông tin)/iu;

export function isPublicPageSummaryQuestion(question: string) {
  return summaryWords.test(question.trim());
}

export function publicPageContextFromPath(pathname: string): PublicPageContext | null {
  const cleanPath = pathname.split("?")[0].split("#")[0];
  const patterns: Array<[PublicEntityType, RegExp]> = [
    ["campaign", /^\/campaigns\/([^/]+)$/u],
    ["product", /^\/products\/([^/]+)$/u],
    ["blog", /^\/blog\/(?:posts\/)?([^/]+)$/u],
    ["project", /^\/projects\/([^/]+)$/u],
    ["profile", /^\/(?:profile|users)\/([^/]+)$/u],
  ];
  for (const [type, pattern] of patterns) {
    const match = pattern.exec(cleanPath);
    if (match && match[1] && !["create", "new", "edit", "settings", "me"].includes(match[1])) {
      return { type, id: decodeURIComponent(match[1]) };
    }
  }
  return null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

function numberValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function countList(value: unknown) {
  return Array.isArray(value) ? value.length : 0;
}

function statusLabel(value: unknown) {
  const status = typeof value === "string" ? value : "publicly visible";
  return status.toLocaleLowerCase("vi-VN");
}

function summarizeCampaign(data: Record<string, unknown>, extra: SupplementalPublicData, locale: AssistantLocale) {
  const text = (vi: string, en: string) => pickAssistantText(locale, vi, en);
  const updates = countList(extra.updates);
  const reviews = countList(extra.reviews);
  const counts = asRecord(data._count);
  const rewards = countList(data.rewards);
  const goal = numberValue(data.goalAmount);
  const raised = numberValue(data.currentAmount);
  const progress = goal && raised !== null
    ? text(` Đã đạt ${Math.round((raised / goal) * 100)}% mục tiêu.`, ` Reached ${Math.round((raised / goal) * 100)}% of the goal.`)
    : "";
  return text(
    `Đây là chiến dịch “${String(data.title ?? "chưa có tên")}”, hiện ở trạng thái ${statusLabel(data.status)}. Mục tiêu là ${goal !== null ? goal.toLocaleString("vi-VN") : "chưa công bố"} và đã gây quỹ được ${raised !== null ? raised.toLocaleString("vi-VN") : "chưa có số liệu"}.${progress} Có ${numberValue(counts.pledges) ?? 0} lượt ủng hộ, ${rewards} phần thưởng và ${numberValue(counts.campaign_followers) ?? 0} người theo dõi. Trang có ${updates} cập nhật và ${reviews} phản hồi công khai trong dữ liệu hiện tại. ${String(data.description ?? data.longDescription ?? "Xem phần mô tả để biết thêm chi tiết.")}`,
    `This is the campaign “${String(data.title ?? "untitled")}”, currently ${statusLabel(data.status)}. The goal is ${goal !== null ? goal.toLocaleString("vi-VN") : "not published"} and ${raised !== null ? raised.toLocaleString("vi-VN") : "no figure yet"} has been raised.${progress} There are ${numberValue(counts.pledges) ?? 0} contributions, ${rewards} rewards, and ${numberValue(counts.campaign_followers) ?? 0} followers. The page has ${updates} updates and ${reviews} public responses in the current data. ${String(data.description ?? data.longDescription ?? "See the description for more context.")}`,
  );
}

function summarizeProduct(data: Record<string, unknown>, extra: SupplementalPublicData, locale: AssistantLocale) {
  const text = (vi: string, en: string) => pickAssistantText(locale, vi, en);
  const campaigns = asRecord(data.campaigns);
  const reviews = extra.reviews ?? [];
  const rating = numberValue(data.averageRating);
  const reviewCount = numberValue(data.reviewCount) ?? countList(reviews);
  const soldCount = numberValue(data.soldCount);
  const price = numberValue(data.minAmount) !== null ? numberValue(data.minAmount)!.toLocaleString("vi-VN") : text("chưa công bố", "not published");
  const ratingText = rating !== null
    ? text(`Điểm trung bình ${rating.toFixed(1)}/5 từ ${reviewCount} đánh giá`, `Average rating ${rating.toFixed(1)}/5 from ${reviewCount} reviews`)
    : text(`Có ${reviewCount} đánh giá công khai`, `There are ${reviewCount} public reviews`);
  const soldText = soldCount !== null ? text(` và ${soldCount} lượt ủng hộ/mua thành công`, ` and ${soldCount} successful supports/purchases`) : "";
  const campaignText = campaigns.title ? text(` Sản phẩm thuộc chiến dịch “${String(campaigns.title)}”.`, ` The product belongs to the campaign “${String(campaigns.title)}”.`) : "";
  return text(
    `Đây là sản phẩm “${String(data.title ?? "chưa có tên")}”${data.description ? `: ${String(data.description)}` : "."} Giá từ ${price}. ${ratingText}${soldText}.${campaignText}`,
    `This is the product “${String(data.title ?? "untitled")}"${data.description ? `: ${String(data.description)}` : "."} Price from ${price}. ${ratingText}${soldText}.${campaignText}`,
  );
}

function summarizeBlog(data: Record<string, unknown>, extra: SupplementalPublicData, locale: AssistantLocale) {
  const text = (vi: string, en: string) => pickAssistantText(locale, vi, en);
  const comments = numberValue(data.commentCount) ?? countList(extra.comments);
  const published = data.publishedAt
    ? text(`được đăng ngày ${new Date(String(data.publishedAt)).toLocaleDateString("vi-VN")}`, `was published on ${new Date(String(data.publishedAt)).toLocaleDateString("vi-VN")}`)
    : text("được đăng trên Blog công khai", "was published on the public Blog");
  return text(
    `Bài viết “${String(data.title ?? "chưa có tên")}” ${published}. ${String(data.excerpt ?? "")} Trang hiện có ${numberValue(data.viewCount) ?? 0} lượt xem, ${numberValue(data.likeCount) ?? 0} lượt thích và ${comments} bình luận. Bạn có thể đọc toàn bộ bài trên trang.`,
    `The post “${String(data.title ?? "untitled")}” ${published}. ${String(data.excerpt ?? "")} The post currently has ${numberValue(data.viewCount) ?? 0} views, ${numberValue(data.likeCount) ?? 0} likes, and ${comments} comments. You can read the full piece on the page.`,
  ).replace(/\s+/g, " ").trim();
}

function summarizeProject(data: Record<string, unknown>, locale: AssistantLocale) {
  const text = (vi: string, en: string) => pickAssistantText(locale, vi, en);
  const counts = asRecord(data._count);
  return text(
    `Đây là dự án “${String(data.title ?? "chưa có tên")}”. ${String(data.description ?? "Dự án này chưa có mô tả công khai.")} Dữ liệu công khai hiện cho thấy ${numberValue(counts.campaigns) ?? 0} chiến dịch, ${numberValue(counts.blog_posts) ?? 0} bài viết và ${numberValue(counts.rewards) ?? 0} sản phẩm liên quan.`,
    `This is the project “${String(data.title ?? "untitled")}”. ${String(data.description ?? "This project has no public description yet.")} Public data currently shows ${numberValue(counts.campaigns) ?? 0} campaigns, ${numberValue(counts.blog_posts) ?? 0} posts, and ${numberValue(counts.rewards) ?? 0} related products.`,
  );
}

function summarizeProfile(data: Record<string, unknown>, locale: AssistantLocale) {
  const text = (vi: string, en: string) => pickAssistantText(locale, vi, en);
  const stats = asRecord(data.publicStats);
  const raised = numberValue(stats.totalRaised) !== null
    ? numberValue(stats.totalRaised)!.toLocaleString("vi-VN")
    : text("chưa có tổng công khai", "no public total yet");
  return text(
    `Đây là trang của ${String(data.displayName ?? data.name ?? "người dùng này")}. ${String(data.bio ?? "Chưa có giới thiệu công khai.")} Hồ sơ hiện có ${numberValue(stats.campaignCount) ?? 0} chiến dịch, ${raised} đã gây quỹ công khai và ${numberValue(stats.totalBackers) ?? 0} lượt ủng hộ.`,
    `This is the page of ${String(data.displayName ?? data.name ?? "this user")}. ${String(data.bio ?? "No public introduction yet.")} The profile currently has ${numberValue(stats.campaignCount) ?? 0} campaigns, ${raised} raised in public, and ${numberValue(stats.totalBackers) ?? 0} contributions.`,
  );
}

export function summarizePublicPage(type: PublicEntityType, rawData: unknown, extra: SupplementalPublicData = {}, locale: AssistantLocale = "en") {
  const data = asRecord(rawData);
  switch (type) {
    case "campaign": return summarizeCampaign(data, extra, locale);
    case "product": return summarizeProduct(data, extra, locale);
    case "blog": return summarizeBlog(data, extra, locale);
    case "project": return summarizeProject(data, locale);
    case "profile": return summarizeProfile(data, locale);
  }
}

export function publicSummaryEndpoint(context: PublicPageContext) {
  return `/api/public/entities/${encodeURIComponent(context.type)}/${encodeURIComponent(context.id)}`;
}

export function supplementalSummaryEndpoints(context: PublicPageContext) {
  if (context.type === "campaign") return {
    updates: `/api/campaigns/${encodeURIComponent(context.id)}/updates`,
    reviews: `/api/campaigns/${encodeURIComponent(context.id)}/reviews`,
  };
  if (context.type === "blog") return { comments: `/api/blog/posts/${encodeURIComponent(context.id)}/comments` };
  if (context.type === "product") return { reviews: `/api/products/${encodeURIComponent(context.id)}/reviews` };
  return {};
}

export function isSafePublicSummaryPayload(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value);
}
