import { NextResponse } from "next/server";
import { getConfiguredBrandName } from "@/lib/brand-config";

export async function POST() {
  const brandName = await getConfiguredBrandName();
  return NextResponse.json(
    {
      error: `This payment gateway is turned off. ${brandName} uses an intermediary bank account; creators do not connect MoMo or VNPay.`,
      code: "ESCROW_BANK_ONLY",
    },
    { status: 410 }
  );
}
