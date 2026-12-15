import { NextResponse } from "next/server";
import { getConfiguredBrandName } from "@/lib/brand-config";

async function disabledResponse() {
  const brandName = await getConfiguredBrandName();
  return NextResponse.json(
    {
      error: `Webhooks and payment gateways are off. ${brandName} reconciles intermediary bank transfers via admin settle.`,
      code: "ESCROW_BANK_ONLY",
    },
    { status: 410 }
  );
}

export async function POST() {
  return disabledResponse();
}

export async function GET() {
  return disabledResponse();
}
