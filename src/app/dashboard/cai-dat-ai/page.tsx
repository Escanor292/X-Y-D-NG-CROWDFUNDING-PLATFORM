import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { assistantKeySource, assistantModelFor, getAssistantConfig } from "@/lib/assistant-config";
import { ASSISTANT_MODEL_SUGGESTIONS } from "@/lib/assistant-models";
import { publicUserAiSettings } from "@/lib/ai/user-ai-shared";
import { getDailyAiUsage, getUserAiSettings } from "@/lib/ai/user-ai";
import AiSettingsForm from "./AiSettingsForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Cài đặt AI cá nhân | Tử Tế Fund",
};

export default async function UserAiSettingsPage() {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
  if (!user?.id) redirect("/auth/login");

  const [settings, usage, platform] = await Promise.all([
    getUserAiSettings(user.id),
    getDailyAiUsage(user.id, user.role, user.isAdmin),
    getAssistantConfig(),
  ]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <AiSettingsForm
        initial={publicUserAiSettings(settings)}
        usage={usage}
        platform={{
          enabled: platform.enabled && platform.quickEnabled,
          provider: platform.provider,
          model: assistantModelFor(platform, "quick"),
          hasApiKey: assistantKeySource(platform) !== "missing",
        }}
        suggestions={ASSISTANT_MODEL_SUGGESTIONS}
      />
    </div>
  );
}
