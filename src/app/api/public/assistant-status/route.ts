import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getAssistantConfig } from "@/lib/assistant-config";
import { userHasPermission } from "@/lib/permissions";
import { arePlatformAssistantWidgetsEnabled } from "@/lib/platform-ai-status";

export async function GET() {
  const [remote, config, session] = await Promise.all([
    arePlatformAssistantWidgetsEnabled(),
    getAssistantConfig(),
    auth(),
  ]);
  const [canPlatform, canQuick] = await Promise.all([
    userHasPermission(session?.user, "assistant.use"),
    userHasPermission(session?.user, "assistant.quick"),
  ]);
  const platform = remote && config.enabled && config.platformEnabled && canPlatform;
  const quick = remote && config.enabled && config.quickEnabled && canQuick;
  return NextResponse.json(
    {
      enabled: platform || quick,
      platform,
      quick,
      avatar: { platform: config.platformAvatar, quick: config.quickAvatar },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
