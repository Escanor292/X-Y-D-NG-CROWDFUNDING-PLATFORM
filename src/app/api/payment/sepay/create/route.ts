import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error: "This payment gateway is turned off. Tu Te Fund uses an intermediary bank account; creators do not connect MoMo or VNPay.",
      code: "ESCROW_BANK_ONLY",
    },
    { status: 410 }
  );
}
