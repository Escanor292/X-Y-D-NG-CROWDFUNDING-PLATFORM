import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { acceptConversationRequest } from "@/services/db/chat.service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { conversationId } = await params;
  try {
    await acceptConversationRequest(conversationId, session.user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not accept the request";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
