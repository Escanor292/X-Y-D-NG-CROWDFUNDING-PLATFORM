import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { AssistantModelsError, listAssistantModels } from "@/lib/assistant-models";
import { getUserAiSettings } from "@/lib/ai/user-ai";

/** Danh sách model mà API key riêng của tài khoản thực sự gọi được. */
export async function GET() {
  const session = await auth();
  const user = session?.user as { id?: string } | undefined;
  if (!user?.id) return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });

  const settings = await getUserAiSettings(user.id);
  if (!settings.apiKey) {
    return NextResponse.json(
      { error: "Lưu API key riêng trước, rồi tải danh sách model." },
      { status: 400 },
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const models = await listAssistantModels(
      settings.provider,
      settings.apiKey,
      settings.baseUrl,
      controller.signal,
    );
    return NextResponse.json({ models });
  } catch (error) {
    const message =
      error instanceof AssistantModelsError
        ? error.message
        : "Không tải được danh sách model từ nhà cung cấp.";
    const status = error instanceof AssistantModelsError ? error.status : 502;
    return NextResponse.json({ error: message }, { status });
  } finally {
    clearTimeout(timer);
  }
}
