import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getAssistantConfig } from "@/lib/assistant-config";
import { getAssistantQuotaReport } from "@/lib/assistant-token-quota";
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

  const config = await getAssistantConfig();
  const searchParams = request.nextUrl.searchParams;
  const modelsParam = searchParams.get("models");
  const extraModels = modelsParam ? modelsParam.split(",").map((s) => s.trim()).filter(Boolean) : [];

  const report = await getAssistantQuotaReport(config, extraModels);
  return NextResponse.json(report, { headers: { "Cache-Control": "no-store" } });
}
