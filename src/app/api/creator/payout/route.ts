import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { cancelPayout, getCreatorPayoutOverview, requestPayout } from "@/lib/payout/payout-service";

/**
 * Creator withdrawal request.
 *
 * GET  → current balance and recent requests
 * POST → create a PENDING request; the admin transfers the money and marks it PAID
 */
export async function GET() {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (!user?.id) return NextResponse.json({ error: "Please log in." }, { status: 401 });

  try {
    const overview = await getCreatorPayoutOverview(user.id);
    return NextResponse.json(overview, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[creator/payout:GET]", error);
    return NextResponse.json({ error: "Could not load your wallet." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (!user?.id) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  if (user.role === "BACKER") {
    return NextResponse.json({ error: "Only creators can request a payout." }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  try {
    // A creator can drop a request that is still waiting for the finance team.
    if (body.action === "cancel") {
      const cancelled = await cancelPayout({ id: String(body.id || ""), creatorId: user.id });
      if (!cancelled.ok) return NextResponse.json({ error: cancelled.error }, { status: 400 });
      return NextResponse.json({ success: true, request: cancelled.request, message: cancelled.message });
    }

    const result = await requestPayout({
      creatorId: user.id,
      amount: body.amount,
      bank: body.bank,
      requestKey: String(body.requestKey || ""),
      note: body.note,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error, balance: result.balance }, { status: 400 });
    }
    return NextResponse.json({
      success: true,
      deduped: result.deduped,
      request: result.request,
      balance: result.balance,
      message: result.deduped
        ? "This withdrawal was already requested."
        : "Withdrawal requested. An admin transfers it to your bank account within one working day.",
    });
  } catch (error) {
    console.error("[creator/payout:POST]", error);
    return NextResponse.json({ error: "Could not create the withdrawal request." }, { status: 500 });
  }
}
