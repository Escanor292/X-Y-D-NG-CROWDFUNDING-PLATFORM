import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { canPublishTiers } from "@/lib/membership";
import { createCreatorPoll, getOpenPoll, voteCreatorPoll } from "@/lib/membership-polls";

export async function GET(request: NextRequest) {
  const creatorId = request.nextUrl.searchParams.get("creatorId")?.trim() || "";
  if (!creatorId) return NextResponse.json({ error: "Missing creator" }, { status: 400 });
  const session = await auth();
  const poll = await getOpenPoll(creatorId, session?.user?.id);
  return NextResponse.json({ poll });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
  if (!user?.id) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (typeof body?.pollId === "string") {
    const result = await voteCreatorPoll(user.id, body.pollId, Number(body.optionIndex));
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ ok: true });
  }
  if (!canPublishTiers(user)) return NextResponse.json({ error: "Only the creator can create a poll" }, { status: 403 });
  const options = Array.isArray(body?.options) ? body.options.map((item: unknown) => String(item)) : [];
  const result = await createCreatorPoll(user.id, String(body?.question || ""), options);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(result, { status: 201 });
}
