import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { isAdminActor } from "@/lib/payment/simulate-checkout";
import { userHasPermission } from "@/lib/permissions";
import { listPayoutsForAdmin, reviewPayout } from "@/lib/payout/payout-service";

/**
 * Admin payout queue: approve a withdrawal, reject it, or record the bank transfer that paid it.
 */
const reviewSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["approve", "reject", "mark-paid"]),
  transferRef: z.string().max(100).optional(),
  note: z.string().max(400).optional(),
});

async function requireAdmin() {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
  if (!user?.id) return { error: NextResponse.json({ error: "Please log in." }, { status: 401 }) };
  if (!isAdminActor(user)) return { error: NextResponse.json({ error: "Only admins handle payouts." }, { status: 403 }) };
  if (!(await userHasPermission(user, "admin.finance"))) {
    return { error: NextResponse.json({ error: "Your account does not manage platform finance." }, { status: 403 }) };
  }
  return { user };
}

export async function GET(request: Request) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const status = new URL(request.url).searchParams.get("status") || "ALL";
  try {
    const payouts = await listPayoutsForAdmin(status);
    return NextResponse.json({ payouts }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[admin/payouts:GET]", error);
    return NextResponse.json({ error: "Could not load the payout queue." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = reviewSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request." }, { status: 400 });
  }

  try {
    const result = await reviewPayout({
      id: parsed.data.id,
      action: parsed.data.action,
      adminId: guard.user!.id!,
      transferRef: parsed.data.transferRef,
      note: parsed.data.note,
    });

    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
    return NextResponse.json({ success: true, request: result.request, message: result.message });
  } catch (error) {
    console.error("[admin/payouts:POST]", error);
    return NextResponse.json({ error: "Could not update this payout." }, { status: 500 });
  }
}
