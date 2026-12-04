import { pickAssistantText, type AssistantLocale } from "@/lib/assistant-locale";

export type CatalogHit = {
  type: "project" | "campaign" | "blog" | "product" | "profile";
  title: string;
  href: string;
  excerpt?: string;
};

export function catalogQueryFromQuestion(question: string) {
  return question
    .replace(/^(?:tìm|tìm kiếm|search|hãy tìm|cho tôi xem|liệt kê|có|những)\b/giu, "")
    .replace(/\b(?:dự án|project|blog|bài viết|chiến dịch|campaign|sản phẩm|product|hồ sơ|người dùng)\b/giu, "")
    .replace(/[?!.]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export function formatCatalogAnswer(query: string, hits: CatalogHit[], locale: AssistantLocale = "en") {
  const text = (vi: string, en: string) => pickAssistantText(locale, vi, en);
  if (!hits.length) {
    return text(
      `Mình không tìm thấy dự án, blog, chiến dịch hay sản phẩm công khai nào khớp với “${query}”. Bạn thử một từ khóa khác nhé.`,
      `I could not find a public project, blog, campaign, or product matching “${query}”. Try a different keyword.`,
    );
  }
  const lines = hits.slice(0, 8).map(hit => {
    const label = hit.type === "project"
      ? text("Dự án", "Project")
      : hit.type === "campaign"
        ? text("Chiến dịch", "Campaign")
        : hit.type === "blog"
          ? text("Blog", "Blog")
          : hit.type === "product"
            ? text("Sản phẩm", "Products")
            : text("Hồ sơ", "Profile");
    return `- ${label}: ${hit.title}${hit.excerpt ? ` — ${hit.excerpt}` : ""}`;
  });
  return `${text(`Mình tìm thấy các kết quả công khai liên quan đến “${query}”:`, `I found these public results related to “${query}”:`)}\n${lines.join("\n")}`;
}
