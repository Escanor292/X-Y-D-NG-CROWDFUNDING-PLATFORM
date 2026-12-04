"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Loader2, Send, X } from "lucide-react";
import { AssistantMark } from "@/components/public/AssistantMarks";
import { useI18n, type Locale } from "@/i18n";
import { usePathname } from "next/navigation";
import { commandRefusal, isCommandLikeRequest } from "@/lib/assistant-safety";
import { type PublicAssistantContext, type PublicAssistantSourceType, resolvePublicAssistantContext } from "@/lib/public-page-assistant";

type SourceType = PublicAssistantSourceType;
type PageContext = PublicAssistantContext | null;
type PublicRecord = Record<string, unknown>;
type ChatMessage = { id: string; role: "assistant" | "user"; content: string };

const typeLabels: Record<SourceType, string> = {
  campaign: "campaign",
  product: "product",
  blog: "post",
  project: "project",
  profile: "profile",
};

const typeLabelsVi: Record<SourceType, string> = {
  campaign: "chiến dịch",
  product: "sản phẩm",
  blog: "bài viết",
  project: "dự án",
  profile: "trang cá nhân",
};

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : null;
}

function getData(payload: unknown): PublicRecord | null {
  if (!payload || typeof payload !== "object") return null;
  const value = (payload as { data?: unknown }).data ?? payload;
  return value && typeof value === "object" && !Array.isArray(value) ? value as PublicRecord : null;
}

function authorName(data: PublicRecord): string | null {
  const user = data.users;
  if (user && typeof user === "object") return text((user as PublicRecord).displayName) ?? text((user as PublicRecord).name);
  return null;
}

function publicProjects(data: PublicRecord) {
  if (!Array.isArray(data.projects)) return [];
  return data.projects.flatMap(project => {
    if (!project || typeof project !== "object") return [];
    const record = project as PublicRecord;
    const title = text(record.title);
    return title ? [{ title }] : [];
  }).slice(0, 6);
}

function publicProjectCount(data: PublicRecord) {
  const count = data._count;
  if (count && typeof count === "object" && typeof (count as PublicRecord).projects === "number") return (count as PublicRecord).projects as number;
  return Array.isArray(data.projects) ? data.projects.length : null;
}

function numberValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function relationCount(data: PublicRecord, key: string) {
  const count = data._count;
  return count && typeof count === "object" ? numberValue((count as PublicRecord)[key]) : null;
}

function profileStats(data: PublicRecord) {
  const value = data.publicStats;
  return value && typeof value === "object" ? value as PublicRecord : null;
}

function publicArrayCount(data: PublicRecord, key: string) {
  return Array.isArray(data[key]) ? data[key].length : null;
}

function relatedTitle(data: PublicRecord, key: "campaigns" | "projects") {
  const related = data[key];
  return related && typeof related === "object" ? text((related as PublicRecord).title) : null;
}

function formatMoney(value: unknown): string | null {
  const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(number) ? new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(number) : null;
}

function buildQuickSummary(context: PageContext, data: PublicRecord, locale: Locale): string {
  const L = (vi: string, en: string) => (locale === "vi" ? vi : en);
  if (!context) return L("Mở một trang chi tiết công khai để mình đọc thông tin trên đó.", "Open a public detail page so I can read the information on that page.");
  const title = text(data.title) ?? text(data.displayName) ?? text(data.name) ?? L("Nội dung đang xem", "Content being viewed");
  const description = text(data.excerpt) ?? text(data.description) ?? text(data.longDescription) ?? text(data.content) ?? text(data.bio);
  const facts: string[] = [];
  const author = authorName(data);
  const category = text(data.category);
  const goal = formatMoney(data.goalAmount);
  const raised = formatMoney(data.currentAmount);
  const tags = Array.isArray(data.tags) ? data.tags.filter((tag): tag is string => typeof tag === "string").slice(0, 4) : [];
  const projectCount = context?.sourceType === "profile" ? publicProjectCount(data) : null;
  const projects = context?.sourceType === "profile" ? publicProjects(data) : [];
  const campaignCount = context?.sourceType === "project" ? relationCount(data, "campaigns") : context?.sourceType === "profile" ? numberValue(profileStats(data)?.campaignCount) : null;
  const blogCount = context?.sourceType === "project" ? relationCount(data, "blog_posts") : null;
  const rewardCount = context?.sourceType === "project" ? relationCount(data, "rewards") : null;
  const totalBackers = context?.sourceType === "profile" ? numberValue(profileStats(data)?.totalBackers) : context?.sourceType === "campaign" ? relationCount(data, "pledges") : null;
  const profileRaised = context?.sourceType === "profile" ? formatMoney(profileStats(data)?.totalRaised) : null;
  const viewCount = context?.sourceType === "blog" ? numberValue(data.viewCount) : null;
  const likeCount = context?.sourceType === "blog" ? numberValue(data.likeCount) : null;
  const commentCount = context?.sourceType === "blog" ? numberValue(data.commentCount) : null;
  const rewardCountForCampaign = context?.sourceType === "campaign" ? publicArrayCount(data, "rewards") : null;
  const followerCount = context?.sourceType === "campaign" ? relationCount(data, "campaign_followers") : null;
  const minimumAmount = context?.sourceType === "product" ? formatMoney(data.minAmount) : null;
  const maximumAmount = context?.sourceType === "product" ? formatMoney(data.maxAmount) : null;
  const stock = context?.sourceType === "product" ? numberValue(data.stock) : null;
  const campaignTitle = context?.sourceType === "product" ? relatedTitle(data, "campaigns") : null;
  const productProjectTitle = context?.sourceType === "product" ? relatedTitle(data, "projects") : null;
  if (author) facts.push(L(`Tạo bởi: ${author}`, `Created by: ${author}`));
  if (category) facts.push(L(`Danh mục: ${category}`, `Category: ${category}`));
  if (goal) facts.push(L(`Mục tiêu: ${goal}`, `Goal: ${goal}`));
  if (raised) facts.push(L(`Đã huy động: ${raised}`, `Raised: ${raised}`));
  if (tags.length) facts.push(L(`Chủ đề: ${tags.join(", ")}`, `Topics: ${tags.join(", ")}`));
  if (projectCount !== null) facts.push(L(`Dự án công khai: ${projectCount}`, `Public projects: ${projectCount}`));
  if (projects.length) facts.push(L(`Dự án gần đây: ${projects.map(project => project.title).join(", ")}`, `Recent projects: ${projects.map(project => project.title).join(", ")}`));
  if (campaignCount !== null) facts.push(L(`Chiến dịch công khai: ${campaignCount}`, `Public campaigns: ${campaignCount}`));
  if (blogCount !== null) facts.push(L(`Bài viết công khai: ${blogCount}`, `Public posts: ${blogCount}`));
  if (rewardCount !== null) facts.push(L(`Sản phẩm công khai: ${rewardCount}`, `Public products: ${rewardCount}`));
  if (profileRaised) facts.push(L(`Đã huy động: ${profileRaised}`, `Raised: ${profileRaised}`));
  if (totalBackers !== null) facts.push(L(`Người ủng hộ: ${totalBackers}`, `Backers: ${totalBackers}`));
  if (viewCount !== null) facts.push(L(`Lượt xem: ${viewCount}`, `Views: ${viewCount}`));
  if (likeCount !== null) facts.push(L(`Lượt thích: ${likeCount}`, `Likes: ${likeCount}`));
  if (commentCount !== null) facts.push(L(`Bình luận: ${commentCount}`, `Comments: ${commentCount}`));
  if (rewardCountForCampaign !== null) facts.push(L(`Quà tặng công khai: ${rewardCountForCampaign}`, `Public rewards: ${rewardCountForCampaign}`));
  if (followerCount !== null) facts.push(L(`Người theo dõi: ${followerCount}`, `Followers: ${followerCount}`));
  if (minimumAmount) facts.push(L(`Ủng hộ tối thiểu: ${minimumAmount}`, `Minimum support: ${minimumAmount}`));
  if (maximumAmount) facts.push(L(`Tối đa: ${maximumAmount}`, `Maximum: ${maximumAmount}`));
  if (stock !== null) facts.push(L(`Còn lại: ${stock}`, `Remaining: ${stock}`));
  if (campaignTitle) facts.push(L(`Chiến dịch: ${campaignTitle}`, `Campaign: ${campaignTitle}`));
  if (productProjectTitle) facts.push(L(`Dự án: ${productProjectTitle}`, `Project: ${productProjectTitle}`));
  return [`${title}`, description ? description.slice(0, 420) : L(`Mình nhận ra đây là ${typeLabelsVi[context.sourceType]}.`, `I recognized this as a ${typeLabels[context.sourceType]}.`), facts.length ? facts.join(" · ") : L("Bạn có thể hỏi thêm về nội dung, tiến độ hoặc người tạo.", "You can ask more about the content, progress, or creator.")].join("\n\n");
}

function answerQuestion(question: string, context: PageContext, data: PublicRecord, locale: Locale): string {
  const L = (vi: string, en: string) => (locale === "vi" ? vi : en);
  if (isCommandLikeRequest(question)) return commandRefusal(locale);
  const normalized = question.toLocaleLowerCase("vi-VN");
  const title = text(data.title) ?? text(data.displayName) ?? text(data.name) ?? L("nội dung này", "this content");
  const author = authorName(data);
  const goal = formatMoney(data.goalAmount);
  const raised = formatMoney(data.currentAmount);
  const description = text(data.excerpt) ?? text(data.description) ?? text(data.longDescription) ?? text(data.content) ?? text(data.bio);
  const projectCount = context?.sourceType === "profile" ? publicProjectCount(data) : null;
  const projects = context?.sourceType === "profile" ? publicProjects(data) : [];
  const campaignCount = context?.sourceType === "project" ? relationCount(data, "campaigns") : context?.sourceType === "profile" ? numberValue(profileStats(data)?.campaignCount) : null;
  const blogCount = context?.sourceType === "project" ? relationCount(data, "blog_posts") : null;
  const totalBackers = context?.sourceType === "profile" ? numberValue(profileStats(data)?.totalBackers) : context?.sourceType === "campaign" ? relationCount(data, "pledges") : null;
  const minimumAmount = context?.sourceType === "product" ? formatMoney(data.minAmount) : null;
  const stock = context?.sourceType === "product" ? numberValue(data.stock) : null;
  const asksAboutProjectCount = /(bao nhiêu|mấy|số lượng|có.*dự án|dự án.*có|how many|number of|count)/.test(normalized) && /(dự án|project)/.test(normalized);
  const asksAboutProjectNames = /(dự án nào|tên dự án|liệt kê.*dự án|which projects|project names|list.*projects)/.test(normalized);
  if (asksAboutProjectCount && projectCount !== null) return L(`${title} có ${projectCount} dự án công khai.${projects.length ? ` Đang hiển thị: ${projects.map(project => project.title).join(", ")}.` : ""}`, `${title} has ${projectCount} public projects.${projects.length ? ` Showing: ${projects.map(project => project.title).join(", ")}.` : ""}`);
  if (asksAboutProjectNames && projects.length) return L(`Các dự án công khai hiện có của ${title}: ${projects.map(project => project.title).join(", ")}.`, `Public projects currently shown for ${title}: ${projects.map(project => project.title).join(", ")}.`);
  if (/(bao nhiêu|mấy|số lượng|how many|number of).*(chiến dịch|campaign)|(chiến dịch|campaign).*(bao nhiêu|mấy|số lượng|how many|number of)/.test(normalized) && campaignCount !== null) return L(`${title} có ${campaignCount} chiến dịch công khai.`, `${title} has ${campaignCount} public campaigns.`);
  if (/(bao nhiêu|mấy|số lượng|how many|number of).*(bài viết|blog|posts?)|(bài viết|blog|posts?).*(bao nhiêu|mấy|số lượng|how many|number of)/.test(normalized) && blogCount !== null) return L(`${title} có ${blogCount} bài viết công khai.`, `${title} has ${blogCount} public posts.`);
  if (/(bao nhiêu|mấy|số lượng|how many|number of).*(người ủng hộ|backers?)|(người ủng hộ|backers?).*(bao nhiêu|mấy|số lượng|how many|number of)/.test(normalized) && totalBackers !== null) return L(`${title} có ${totalBackers} người ủng hộ được hiển thị công khai.`, `${title} has ${totalBackers} backers shown publicly.`);
  if (/(giá|mức ủng hộ|tối thiểu|bao nhiêu tiền|price|minimum|how much)/.test(normalized) && minimumAmount) return L(`Mức ủng hộ tối thiểu công khai của “${title}” là ${minimumAmount}.`, `The public minimum support for “${title}” is ${minimumAmount}.`);
  if (/(còn hàng|tồn kho|còn lại|in stock|stock|remaining|left)/.test(normalized) && stock !== null) return L(`Số lượng còn lại công khai của “${title}” là ${stock}.`, `The public remaining quantity for “${title}” is ${stock}.`);
  if (/(ai tạo|tác giả|người tạo|chủ dự án|who (made|created)|author|creator)/.test(normalized) && author) return L(`${author} là người được hiển thị công khai cho ${typeLabelsVi[context!.sourceType]} “${title}”.`, `${author} is the person shown publicly for this ${typeLabels[context!.sourceType]} “${title}”.`);
  if (/(mục tiêu|gây quỹ|tiến độ|đã huy động|ủng hộ|goal|raised|progress|funding)/.test(normalized) && (goal || raised)) return L([`Tiến độ của “${title}”:`, raised ? `Đã huy động: ${raised}.` : null, goal ? `Mục tiêu: ${goal}.` : null].filter(Boolean).join(" "), [`Progress for “${title}”:`, raised ? `Raised: ${raised}.` : null, goal ? `Goal: ${goal}.` : null].filter(Boolean).join(" "));
  if (/(tóm tắt|nói về|là gì|thông tin|mô tả|summar|about|what is|info|description)/.test(normalized)) return buildQuickSummary(context, data, locale);
  return L(`Theo dữ liệu công khai của “${title}”, ${description ? description.slice(0, 300) : `${typeLabelsVi[context!.sourceType]} bạn đang xem`}. Mình chỉ trả lời dựa trên thông tin công khai trên trang này.`, `From the public data for “${title}”, ${description ? description.slice(0, 300) : `this is the ${typeLabels[context!.sourceType]} you are viewing`}. I can only answer from the public information on this page.`);
}

export default function QuickPageAssistant({ avatar = "" }: { avatar?: string } = {}) {
  const { locale } = useI18n();
  const pathname = usePathname();
  const context = useMemo(() => resolvePublicAssistantContext(pathname), [pathname]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<PublicRecord | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [asking, setAsking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const hasLoaded = useRef<string | null>(null);

  useEffect(() => {
    hasLoaded.current = null;
    setData(null);
    setLoadError(null);
    setMessages([]);
  }, [context?.sourceId, context?.sourceType]);

  useEffect(() => {
    if (!open || !context) return;
    const key = `${locale}:${context.sourceType}:${context.sourceId}`;
    if (hasLoaded.current === key) return;
    hasLoaded.current = key;
    const controller = new AbortController();
    setLoading(true);
    fetch(`/api/public/entities/${context.sourceType}/${encodeURIComponent(context.sourceId)}`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("not-found");
        return response.json();
      })
      .then(payload => {
        const record = getData(payload);
        if (!record) throw new Error("invalid-data");
        setData(record);
        setMessages([{ id: "welcome", role: "assistant", content: buildQuickSummary(context, record, locale) }]);
      })
      .catch(error => {
        if (error.name !== "AbortError") setLoadError(locale === "vi" ? "Không tải được thông tin công khai của trang này." : "Could not load this page's public info.");
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [context, open, locale]);

  useEffect(() => {
    const handleOtherOpen = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail !== "quick-page") {
        setOpen(false);
      }
    };
    window.addEventListener("assistant:open", handleOtherOpen);
    return () => window.removeEventListener("assistant:open", handleOtherOpen);
  }, []);

  function togglePanel() {
    setOpen(value => {
      const next = !value;
      if (next) {
        window.dispatchEvent(new CustomEvent("assistant:open", { detail: "quick-page" }));
      }
      return next;
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || !context || !data || asking) return;
    const now = Date.now();
    const answerId = `assistant-${now}`;
    const local = answerQuestion(question, context, data, locale);
    setMessages(current => [
      ...current,
      { id: `user-${now}`, role: "user", content: question },
      { id: answerId, role: "assistant", content: local },
    ]);
    setDraft("");
    if (!local.startsWith("From the public data for")) return;
    setAsking(true);
    try {
      const response = await fetch("/api/public/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question, page: context, publicData: data, sources: [], locale, scope: "quick" }),
        cache: "no-store",
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || typeof payload?.answer !== "string") return;
      setMessages(current => current.map(message => (message.id === answerId ? { ...message, content: payload.answer } : message)));
    } catch {
      // the page-data answer already shown is the fallback
    } finally {
      setAsking(false);
    }
  }

  function selectPrompt(value: string) {
    setDraft(value);
    requestAnimationFrame(() => document.getElementById("quick-page-assistant-input")?.focus());
  }

  if (!context) return null;
  const contextLabel = `Viewing: ${typeLabels[context.sourceType]}`;

  return <div className={`fixed bottom-20 right-3 md:bottom-6 md:right-6 transition-all duration-200 ${open ? "z-[75]" : "z-[70]"}`}>
    {open && <section role="region" aria-label="Page assistant" className="mb-3 flex h-[min(560px,calc(100vh-8rem))] w-[min(368px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.22)]">
      <header className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-2"><span className="grid h-8 w-8 shrink-0 place-items-center"><AssistantMark variant="droplet" compact src={avatar} /></span><div className="min-w-0"><p className="text-sm font-bold text-slate-900">Quick ask</p><p className="truncate text-xs text-slate-500">{contextLabel}</p></div></div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant" className="grid h-8 w-8 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"><X size={18} /></button>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-3">
        {loading && <div className="flex items-center gap-2 rounded-2xl bg-white p-3 text-sm text-slate-500 shadow-sm"><Loader2 className="h-4 w-4 animate-spin text-emerald-600" />Reading public info…</div>}
        {asking && <div className="flex items-center gap-2 rounded-2xl bg-white p-3 text-sm text-slate-500 shadow-sm"><Loader2 className="h-4 w-4 animate-spin text-emerald-600" />Asking the assistant…</div>}
        {loadError && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{loadError}</div>}
        {messages.map(message => <div key={message.id} className={message.role === "user" ? "ml-10 rounded-2xl rounded-br-md bg-emerald-600 px-3 py-2 text-sm leading-relaxed text-white" : "mr-5 whitespace-pre-line rounded-2xl rounded-bl-md bg-white px-3 py-2 text-sm leading-relaxed text-slate-700 shadow-sm ring-1 ring-slate-100"}>{message.content}</div>)}
      </div>
      {context && data && <div className="border-t border-slate-100 bg-white p-3"><div className="mb-2 flex gap-2 overflow-x-auto pb-1"><button type="button" onClick={() => selectPrompt("Summarize this page")} className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">Summary</button><button type="button" onClick={() => selectPrompt("Creator details")} className="shrink-0 rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600">Creator</button></div><form onSubmit={submit} className="flex items-center gap-2"><input id="quick-page-assistant-input" value={draft} onChange={event => setDraft(event.target.value)} placeholder="Ask about this page…" className="min-w-0 flex-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /><button type="submit" disabled={!draft.trim()} aria-label="Send a question" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200"><Send size={16} /></button></form></div>}
    </section>}
    <button type="button" onClick={togglePanel} aria-expanded={open} aria-label={open ? "Collapse assistant" : "Open quick assistant"} className="group relative grid h-12 w-12 place-items-center rounded-2xl border border-cyan-100 bg-white text-slate-900 shadow-[0_8px_24px_rgba(14,116,144,0.18)] transition hover:-translate-y-0.5 hover:border-cyan-300 hover:bg-cyan-50 focus:outline-none focus:ring-4 focus:ring-cyan-200 md:h-14 md:w-14"><span className="absolute -top-8 right-0 hidden whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white group-hover:block">Quick ask</span>{open ? <ChevronDown size={23} /> : <AssistantMark variant="droplet" src={avatar} className="h-9 w-9" />}</button>
  </div>;
}
