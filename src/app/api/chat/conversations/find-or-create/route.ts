import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { startConversation } from "@/services/db/chat.service";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { participantId } = await req.json();
    if (!participantId) {
      return NextResponse.json({ error: "participantId is required" }, { status: 400 });
    }
    if (session.user.id === participantId) {
      return NextResponse.json({ error: "You can't message yourself" }, { status: 400 });
    }

    const result = await startConversation(session.user.id, participantId);
    return NextResponse.json(result.conversation);
  } catch (error: any) {
    console.error("[POST /api/chat/conversations/find-or-create]", error);
    const message = error?.message || "Could not create the conversation";
    const status = /not found/i.test(message) ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
