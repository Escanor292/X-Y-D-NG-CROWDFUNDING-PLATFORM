import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import { isAdminActor, wipeSimulatedPledges } from "@/lib/payment/simulate-checkout";

export async function DELETE() {
  const session = await auth();
  if (!session?.user || !isAdminActor(session.user) || !(await userHasPermission(session.user, "admin.system"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const result = await wipeSimulatedPledges();
    return NextResponse.json({
      success: true,
      removed: result.removed,
      total: result.total,
      message: result.total
        ? `Removed ${result.removed}/${result.total} simulated orders from the amount raised and the supporter list.`
        : "No simulated orders.",
    });
  } catch (error) {
    console.error("[admin/simulation]", error);
    return NextResponse.json({ error: "Could not delete simulation data." }, { status: 500 });
  }
}
