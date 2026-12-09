import { NextResponse } from "next/server";
import { unauthorizedCron } from "@/lib/cron-auth";
import { syncSepayTransactions } from "@/lib/payment/sepay-reconcile";

/**
 * CRON: replay bank transfers SePay recorded but our webhook missed.
 * Safe to run on a schedule: `bank_transactions.sepayId` is unique, so a transfer already
 * applied is skipped instead of settling an order twice.
 */
export async function GET(request: Request) {
  const denied = await unauthorizedCron(request);
  if (denied) return denied;
  const dryRun = new URL(request.url).searchParams.get("dry") === "1";
  const result = await syncSepayTransactions({ limit: 50, dryRun });
  return NextResponse.json(result, { status: result.configured ? 200 : 503 });
}
