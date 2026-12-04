import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { action, amount } = body;

  if (action === "ADD_ESCROW") {
    return NextResponse.json({
      success: true,
      message: `🧪 [Simulation] Simulated a buyer paying by VietQR: +${Number(amount || 1500000).toLocaleString()}₫ into the 7-day escrow fund.`,
    });
  }

  if (action === "RELEASE_ESCROW") {
    return NextResponse.json({
      success: true,
      message: "🧪 [Simulation] 7-day hold expired: escrow funds released to Available balance (5% platform fee deducted automatically).",
    });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

