import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { AssistantModelError, completeAssistantText } from "@/lib/assistant-model";
import { getAssistantConfig, withAssistantScope, type AssistantScope } from "@/lib/assistant-config";
import { parseAssistantLocale } from "@/lib/assistant-locale";
import { commandRefusal, isCommandLikeRequest } from "@/lib/assistant-safety";
import { userHasPermission } from "@/lib/permissions";
import { arePlatformAssistantWidgetsEnabled } from "@/lib/platform-ai-status";
import { redisRateLimit } from "@/lib/redis";
import { redactPiiForAi } from "@/lib/compliance/pii-redact";

const MAX_QUESTION_CHARS = 1_200;
const MAX_CONTEXT_CHARS = 28_000;
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 10;
const requestLog = new Map<string, number[]>();

function clientKey(request: NextRequest) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonymous";
}

function localAllowed(request: NextRequest) {
  const now = Date.now();
  const key = clientKey(request);
  const recent = (requestLog.get(key) || []).filter(time => now - time < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) return false;
  recent.push(now);
  requestLog.set(key, recent);
  if (requestLog.size > 2_000) {
    for (const [storedKey, times] of requestLog) {
      if (!times.some(time => now - time < WINDOW_MS)) requestLog.delete(storedKey);
    }
  }
  return true;
}

async function allowed(request: NextRequest) {
  const remote = await redisRateLimit(`cfvn:rl:assistant:${clientKey(request)}`, MAX_REQUESTS_PER_WINDOW, 60);
  if (remote === "limited") return false;
  if (remote === "ok") return true;
  return localAllowed(request);
}

function sanitize(value: unknown, depth = 0): unknown {
  if (depth > 5) return "[truncated]";
  if (typeof value === "string") {
    return value.replace(/(?:sk|ghp|github_pat|xox[baprs]|AIza)[A-Za-z0-9_\-]{12,}/gi, "[sensitive data hidden]").slice(0, 3_000);
  }
  if (typeof value === "number" || typeof value === "boolean" || value === null) return value;
  if (Array.isArray(value)) return value.slice(0, 40).map(item => sanitize(item, depth + 1));
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value).slice(0, 80)) {
      if (/token|secret|password|otp|credential|private.?key|access.?key/i.test(key)) continue;
      result[key] = sanitize(item, depth + 1);
    }
    return result;
  }
  return "[not supported]";
}

export async function POST(request: NextRequest) {
  const session = await auth();
  const canUseAssistant = (await userHasPermission(session?.user, "assistant.use")) || (await userHasPermission(session?.user, "assistant.quick"));
  if (!canUseAssistant) {
    return NextResponse.json({ error: "Your account does not have permission to use the chatbot." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  if (!(await arePlatformAssistantWidgetsEnabled())) {
    return NextResponse.json({ error: "The AI assistant is off." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  if (!(await allowed(request))) {
    return NextResponse.json({ error: "You're sending a bit fast. Please try again in a minute." }, { status: 429, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const body = await request.json();
    const question = typeof body?.question === "string" ? body.question.trim().slice(0, MAX_QUESTION_CHARS) : "";
    if (!question) return NextResponse.json({ error: "Missing question" }, { status: 400 });
    const locale = parseAssistantLocale(body?.locale);
    const commandLike = isCommandLikeRequest(question) || /(?:chạy|thực thi|execute|run)[\s\S]{0,40}(?:lệnh|command|script|mã|code)|(?:lệnh|command|script|code)[\s\S]{0,40}(?:chạy|thực thi|execute|run)/iu.test(question);
    if (commandLike) return NextResponse.json({ answer: commandRefusal(locale) }, { headers: { "Cache-Control": "no-store" } });
    const context = JSON.stringify(sanitize({ page: body?.page, publicData: body?.publicData }), null, 2).slice(0, MAX_CONTEXT_CHARS);
    const sources = Array.isArray(body?.sources) ? body.sources.filter((source: unknown) => source && typeof source === "object" && typeof (source as { href?: unknown }).href === "string" && String((source as { href: string }).href).startsWith("/")).slice(0, 6).map((source: { label?: unknown; href: string }) => ({ label: typeof source.label === "string" ? source.label.slice(0, 120) : "Public source", href: source.href.slice(0, 300) })) : [];
    const input = `User question:\n${redactPiiForAi(question)}\n\n<public_data>\n${redactPiiForAi(context)}\n</public_data>`;
    const scope: AssistantScope = body?.scope === "quick" ? "quick" : "platform";
    const stored = await getAssistantConfig();
    if (!stored.enabled || (scope === "quick" ? !stored.quickEnabled : !stored.platformEnabled)) {
      return NextResponse.json({ error: "The AI assistant is off." }, { status: 403, headers: { "Cache-Control": "no-store" } });
    }
    const config = withAssistantScope(stored, scope);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18_000);
    let answer = "";
    try {
      answer = await completeAssistantText(input, config, controller.signal, locale);
    } finally {
      clearTimeout(timer);
    }
    if (!answer) return NextResponse.json({ error: "AI could not generate a reply" }, { status: 502, headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ answer, sources }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AssistantModelError) {
      return NextResponse.json({ error: error.message }, { status: error.status, headers: { "Cache-Control": "no-store", ...(error.status === 429 ? { "Retry-After": "60" } : {}) } });
    }
    if (error instanceof DOMException && error.name === "AbortError") return NextResponse.json({ error: "The AI took too long. Try again with a shorter question." }, { status: 504, headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ error: "AI is temporarily unavailable" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
