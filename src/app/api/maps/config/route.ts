import { NextResponse } from "next/server";
import { getGoongClientConfig } from "@/lib/goong";

export async function GET() {
  const config = await getGoongClientConfig();
  return NextResponse.json(config);
}
