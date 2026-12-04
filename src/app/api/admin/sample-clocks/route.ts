import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import { isAdminActor } from "@/lib/payment/simulate-checkout";
import { refreshSampleClocks } from "@/lib/sample-clocks";

export async function POST() {
  const session = await auth();
  if (!session?.user || !isAdminActor(session.user) || !(await userHasPermission(session.user, "admin.system"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const result = await refreshSampleClocks();
    const message = result.scanned === 0
      ? "No sample data found to refresh."
      : result.campaignsUpdated === 0 && result.deliveriesUpdated === 0
        ? `Checked ${result.scanned} sample campaigns. None are about to expire or locked for being overdue.`
        : `Refreshed ${result.campaignsUpdated} sample campaigns (${result.reopened} deadline-locked campaigns reopened) and ${result.deliveriesUpdated} pre-order delivery dates.`;
    return NextResponse.json({ success: true, ...result, message });
  } catch (error) {
    console.error("[admin/sample-clocks]", error);
    return NextResponse.json({ error: "Could not refresh the sample data." }, { status: 500 });
  }
}
