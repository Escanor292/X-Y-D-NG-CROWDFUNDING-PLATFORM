import { NextResponse } from "next/server";
import { unauthorizedCron } from "@/lib/cron-auth";
import { refundLateCarrierHandoffs } from "@/lib/ship-sla";
import { autoReleaseHeldRewards } from "@/lib/payment/release-reward";

/** CRON: refund orders that are 2 days past the ship-by date and still not handed to a carrier. */
export async function GET(request: Request) {
  const denied = await unauthorizedCron(request);
  if (denied) return denied;
  try {
    const result = await refundLateCarrierHandoffs();
    const released = await autoReleaseHeldRewards();
    return NextResponse.json({
      success: true,
      ...result,
      ...released,
      message: `Refunded ${result.refundedCount} late orders. Released ${released.released} orders that include a reward.`,
    });
  } catch (error: any) {
    console.error("Cron Error (ship-sla):", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
