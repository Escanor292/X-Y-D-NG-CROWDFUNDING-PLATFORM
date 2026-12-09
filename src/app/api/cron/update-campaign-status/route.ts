import { NextResponse } from "next/server";
import { closeExpiredCampaigns } from "@/lib/campaign-lifecycle";
import { unauthorizedCron } from "@/lib/cron-auth";

/**
 * CRON: Close campaigns on their end date.
 * The goal is only checked when the deadline passes (all-or-nothing, no stock). Do not close early just because the goal is met.
 */
export async function GET(request: Request) {
  const denied = await unauthorizedCron(request);
  if (denied) return denied;
  try {
    const result = await closeExpiredCampaigns();
    return NextResponse.json({
      success: true,
      ...result,
      message: `Closed ${result.closedCount} expired campaigns.`,
    });
  } catch (error: any) {
    console.error("Cron Error (update status):", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
