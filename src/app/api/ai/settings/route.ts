import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  assistantKeySource,
  assistantModelFor,
  getAssistantConfig,
} from "@/lib/assistant-config";
import { publicUserAiSettings } from "@/lib/ai/user-ai-shared";
import {
  getDailyAiUsage,
  getUserAiSettings,
  saveUserAiSettings,
  UserAiSettingsError,
} from "@/lib/ai/user-ai";

/**
 * The signed-in account's own AI settings: platform key with a daily allowance,
 * or a personal provider key with its own model.
 */

async function currentUser() {
  const session = await auth();
  const user = session?.user as
    | { id?: string; role?: string; isAdmin?: boolean }
    | undefined;
  return user?.id ? user : null;
}

async function payload(userId: string, role?: string, isAdmin?: boolean) {
  const [settings, platform, usage] = await Promise.all([
    getUserAiSettings(userId),
    getAssistantConfig(),
    getDailyAiUsage(userId, role, isAdmin),
  ]);
  return {
    settings: publicUserAiSettings(settings),
    usage,
    platform: {
      enabled: platform.enabled && platform.quickEnabled,
      provider: platform.provider,
      model: assistantModelFor(platform, "quick"),
      hasApiKey: assistantKeySource(platform) !== "missing",
    },
  };
}

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  return NextResponse.json(await payload(user.id!, user.role, user.isAdmin));
}

export async function PUT(request: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  try {
    await saveUserAiSettings(user.id!, body, { clearApiKey: body?.clearApiKey === true });
  } catch (error) {
    const message =
      error instanceof UserAiSettingsError ? error.message : "Không lưu được cài đặt AI.";
    const status = error instanceof UserAiSettingsError ? error.status : 500;
    return NextResponse.json({ error: message }, { status });
  }

  return NextResponse.json(await payload(user.id!, user.role, user.isAdmin));
}
