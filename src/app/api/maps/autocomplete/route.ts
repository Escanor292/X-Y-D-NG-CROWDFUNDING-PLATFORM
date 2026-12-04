import { NextRequest, NextResponse } from "next/server";
import { autocompletePlaces, getPlaceDetail } from "@/lib/goong";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const placeId = searchParams.get("place_id");
  const input = searchParams.get("input");

  if (placeId) {
    const detail = await getPlaceDetail(placeId);
    return NextResponse.json({ detail });
  }

  if (input) {
    const limitParam = Number(searchParams.get("limit") || "6");
    const predictions = await autocompletePlaces(input, Number.isFinite(limitParam) ? limitParam : 6);
    return NextResponse.json({ predictions });
  }

  return NextResponse.json({ error: "Missing input or place_id parameter" }, { status: 400 });
}
