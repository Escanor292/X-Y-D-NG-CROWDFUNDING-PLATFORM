import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  assistantKeySource,
  getAssistantConfig,
  withAssistantScope,
} from "@/lib/assistant-config";
import { AssistantModelError, completeAssistantText, type AssistantImage } from "@/lib/assistant-model";
import { buildQuickAiPrompt, isQuickAiTask, isQuickAiTone } from "@/lib/ai/quick-assist";
import { dailyResetLabel } from "@/lib/ai/user-ai-shared";
import {
  consumeDailyAiUsage,
  getUserAiSettings,
  personalAssistantConfig,
} from "@/lib/ai/user-ai";
import { redisRateLimit } from "@/lib/redis";
import { redactPiiForAi } from "@/lib/compliance/pii-redact";

/**
 * Short writing jobs for creators and admins: campaign copy, progress updates, blog drafts,
 * product and project descriptions, comment replies.
 *
 * Since the per-account AI settings page exists, an account with its own API key calls
 * that key and its model; everyone else falls back to the platform key with a daily quota.
 */

const WINDOW_SECONDS = 60 * 60;
const LIMIT_CREATOR = 30;
const LIMIT_MEMBER = 10;
const LIMIT_OWN_KEY = 60;

/** Tasks a regular signed-in member may use too, e.g. writing a blog post. */
const MEMBER_TASKS = new Set(["reply", "blog", "blog-headline"]);

const IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BASE64 = 6_000_000; // ~4.5MB binary

function canWrite(user: { role?: string; isAdmin?: boolean } | undefined) {
  return user?.role === "ADMIN" || user?.role === "CREATOR" || user?.isAdmin === true;
}

function normalizeImage(raw: unknown): AssistantImage | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as { mimeType?: unknown; data?: unknown };
  const mimeType = typeof value.mimeType === "string" ? value.mimeType.toLowerCase() : "";
  const data = typeof value.data === "string" ? value.data : "";
  if (!IMAGE_MIME_TYPES.has(mimeType) || !data || data.length > MAX_IMAGE_BASE64) return null;
  return { mimeType, data };
}

export async function POST(request: NextRequest) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
  if (!user?.id) return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const task = body?.task;
  if (!isQuickAiTask(task)) {
    return NextResponse.json({ error: "Loại nội dung không hợp lệ." }, { status: 400 });
  }

  // Blog writing and comment replies are for every signed-in supporter; the rest is creator/admin work.
  const isMemberTask = !canWrite(user) && MEMBER_TASKS.has(task);
  if (!canWrite(user) && !isMemberTask) {
    return NextResponse.json(
      { error: "Chỉ tài khoản Creator hoặc Admin dùng được trợ lý viết." },
      { status: 403 },
    );
  }

  // Validate the payload before spending a quota slot on it.
  const image = normalizeImage(body?.image);
  if (task === "product-from-image" && !image) {
    return NextResponse.json(
      { error: "Hãy tải ảnh sản phẩm (JPG, PNG hoặc WEBP, tối đa 4MB)." },
      { status: 400 },
    );
  }

  const platformConfig = await getAssistantConfig();
  if (!platformConfig.enabled) {
    return NextResponse.json({ error: "Trợ lý AI đang tắt trong phần quản trị." }, { status: 403 });
  }

  const settings = await getUserAiSettings(user.id);
  const personalConfig = personalAssistantConfig(platformConfig, settings);
  if (!personalConfig && assistantKeySource(platformConfig) === "missing") {
    return NextResponse.json(
      {
        error:
          "AI của nền tảng chưa có API key. Vào Cài đặt AI cá nhân để nhập key riêng, hoặc báo Admin.",
      },
      { status: 503 },
    );
  }

  const limit = personalConfig ? LIMIT_OWN_KEY : isMemberTask ? LIMIT_MEMBER : LIMIT_CREATOR;
  const quotaKey = personalConfig ? `ai:writer:own:${user.id}` : `ai:writer:${user.id}`;
  const quota = await redisRateLimit(quotaKey, limit, WINDOW_SECONDS);
  if (quota === "limited") {
    return NextResponse.json(
      { error: `Bạn đã dùng trợ lý ${limit} lần trong một giờ. Thử lại sau ít phút.` },
      { status: 429 },
    );
  }

  let remainingToday: number | null = null;
  if (!personalConfig) {
    const usage = await consumeDailyAiUsage(user.id, user.role, user.isAdmin);
    if (!usage.allowed) {
      return NextResponse.json(
        {
          error: `Bạn đã dùng hết ${usage.limit} lượt AI của nền tảng hôm nay. Hạn mức làm mới lúc ${dailyResetLabel()}. Muốn dùng tiếp, hãy nhập API key riêng trong Cài đặt AI cá nhân.`,
          remainingToday: 0,
          limitToday: usage.limit,
        },
        { status: 429 },
      );
    }
    remainingToday = usage.unlimited ? null : usage.remaining;
  }

  const config = personalConfig || platformConfig;

  const { prompt, locale } = buildQuickAiPrompt({
    task,
    brief: typeof body?.brief === "string" ? body.brief : "",
    title: typeof body?.title === "string" ? body.title : "",
    current: typeof body?.current === "string" ? body.current : "",
    tone: isQuickAiTone(body?.tone) ? body.tone : "friendly",
    language: body?.language === "en" ? "en" : "vi",
    hasImage: Boolean(image),
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    const safePrompt = redactPiiForAi(prompt);
    const text = await completeAssistantText(
      safePrompt,
      withAssistantScope(config, "quick"),
      controller.signal,
      locale,
      3000,
      image ? [image] : [],
    );
    return NextResponse.json({
      text,
      task,
      meta: {
        keySource: personalConfig ? "personal" : "platform",
        remainingToday,
      },
    });
  } catch (error) {
    const message =
      error instanceof AssistantModelError
        ? error.status === 503
          ? "API key hoặc model không được chấp nhận. Kiểm tra lại trong Cài đặt AI cá nhân."
          : error.message
        : error instanceof DOMException && error.name === "AbortError"
          ? "AI phản hồi quá lâu. Thử lại với ghi chú ngắn hơn."
          : "Không gọi được AI. Kiểm tra khoá API trong phần Chatbot.";
    const status = error instanceof AssistantModelError ? error.status : 502;
    console.error("[ai/writer]", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: message }, { status });
  } finally {
    clearTimeout(timer);
  }
}
