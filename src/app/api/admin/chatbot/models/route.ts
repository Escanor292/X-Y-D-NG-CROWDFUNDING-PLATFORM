import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getAssistantConfig, normalizeAssistantConfig, resolveAssistantKey } from "@/lib/assistant-config";
import { AssistantModelsError, listAssistantModels } from "@/lib/assistant-models";
import { userHasPermission } from "@/lib/permissions";

function isAdmin(user: unknown) {
  const account = user as { role?: string; isAdmin?: boolean } | undefined;
  return account?.role === "ADMIN" || account?.isAdmin === true;
}

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user || !isAdmin(session.user) || !(await userHasPermission(session.user, "admin.chatbot"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const current = await getAssistantConfig();
  const params = request.nextUrl.searchParams;
  const draft = normalizeAssistantConfig({
    provider: params.get("provider") || current.provider,
    baseUrl: params.get("baseUrl") ?? current.baseUrl,
  }, current);
  const apiKey = resolveAssistantKey(draft);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const models = await listAssistantModels(draft.provider, apiKey, draft.baseUrl, controller.signal);
    return NextResponse.json({ models }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof AssistantModelsError ? error.message : "Không tải được danh sách model.";
    const status = error instanceof AssistantModelsError ? error.status : 502;
    return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
  } finally {
    clearTimeout(timer);
  }
}
