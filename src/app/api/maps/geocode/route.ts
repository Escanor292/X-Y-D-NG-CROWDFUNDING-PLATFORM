import { NextRequest, NextResponse } from "next/server";
import { geocodeAddress } from "@/lib/goong";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get("address");
  if (!address || !address.trim()) {
    return NextResponse.json({ error: "Missing address parameter" }, { status: 400 });
  }
  const location = await geocodeAddress(address);
  return NextResponse.json({ location });
}
