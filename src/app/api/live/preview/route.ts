import { NextRequest, NextResponse } from "next/server";
import { inspectLiveUrl } from "@/lib/live-inspect";

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url")?.trim() || "";
  if (!url || url.length > 500) {
    return NextResponse.json({ error: "Invalid link" }, { status: 400 });
  }

  const preview = await inspectLiveUrl(url);
  if (!preview) {
    return NextResponse.json({ error: "Livestream link not recognized" }, { status: 422 });
  }

  return NextResponse.json(preview, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}
