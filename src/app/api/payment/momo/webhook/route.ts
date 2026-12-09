import { NextResponse } from "next/server";

const BODY = {
  error: "Webhooks and payment gateways are off. Tử Tế Fund reconciles intermediary bank transfers via admin settle.",
  code: "ESCROW_BANK_ONLY",
};

export async function POST() {
  return NextResponse.json(BODY, { status: 410 });
}

export async function GET() {
  return NextResponse.json(BODY, { status: 410 });
}
