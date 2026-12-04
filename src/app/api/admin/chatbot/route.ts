import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  getAssistantConfig,
  normalizeAssistantConfig,
  publicAssistantView,
  saveAssistantConfig,
} from "@/lib/assistant-config";
import { AssistantModelError, completeAssistantText } from "@/lib/assistant-model";
import { userHasPermission } from "@/lib/permissions";

function isAdmin(user: unknown) {
  const account = user as { role?: string; isAdmin?: boolean } | undefined;
  return account?.role === "ADMIN" || account?.isAdmin === true;
}

async function requireChatbotAdmin() {
  const session = await auth();
  if (!session?.user || !isAdmin(session.user) || !(await userHasPermission(session.user, "admin.chatbot"))) {
    return null;
  }
  return session;
}

export async function GET() {
  if (!(await requireChatbotAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const config = await getAssistantConfig();
  return NextResponse.json({
    ...publicAssistantView(config),
    storedApiKey: config.apiKey || "",
  });
}

export async function PATCH(request: NextRequest) {
  if (!(await requireChatbotAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const body = await request.json().catch(() => ({}));
    const saved = await saveAssistantConfig(body, { clearApiKey: body?.clearApiKey === true });
    return NextResponse.json({
      success: true,
      ...publicAssistantView(saved),
      storedApiKey: saved.apiKey || "",
    });
  } catch (error) {
    console.error("[admin/chatbot]", error instanceof Error ? error.message : "save failed");
    return NextResponse.json({ error: "Could not save chatbot settings." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!(await requireChatbotAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const current = await getAssistantConfig();
  const draft = normalizeAssistantConfig(body, current);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18_000);
  try {
    const preview = await completeAssistantText("Reply with exactly one English word: ready", draft, controller.signal);
    return NextResponse.json({ ok: true, preview: preview.slice(0, 240) });
  } catch (error) {
    const message = error instanceof AssistantModelError
      ? error.message
      : error instanceof DOMException && error.name === "AbortError"
        ? "Model took too long to respond."
        : "Could not connect to the model.";
    const status = error instanceof AssistantModelError ? error.status : 502;
    return NextResponse.json({ error: message }, { status });
  } finally {
    clearTimeout(timer);
  }
}
