import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  readIntegrationSettings,
  saveIntegrationSettings,
} from "@/lib/integration-settings";
import { userHasPermission } from "@/lib/permissions";

function isAdmin(user: unknown) {
  const u = user as { role?: string; isAdmin?: boolean } | undefined;
  return u?.role === "ADMIN" || u?.isAdmin === true;
}

export async function GET() {
  const session = await auth();
  if (!session?.user || !isAdmin(session.user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const settings = await readIntegrationSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session?.user || !isAdmin(session.user) || !(await userHasPermission(session.user, "admin.system"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const body = await request.json().catch(() => ({}));
    const patch = body?.settings && typeof body.settings === "object" ? body.settings : body;
    const saved = await saveIntegrationSettings(patch);
    return NextResponse.json({ success: true, settings: saved });
  } catch (error) {
    console.error("[admin/integration-settings]", error);
    return NextResponse.json({ error: "Could not save integration settings." }, { status: 500 });
  }
}
