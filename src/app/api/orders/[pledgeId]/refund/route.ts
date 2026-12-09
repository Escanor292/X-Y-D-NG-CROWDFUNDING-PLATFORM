import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { isAdminActor } from "@/lib/payment/simulate-checkout";
import { isSimulationMode } from "@/lib/platform-settings";
import { cleanEvidence } from "@/lib/payment/refund-evidence";
import { completeRefund, rejectRefund, requestRefund, simulateRefund, startManualRefund } from "@/lib/payment/refund";
import { payRefundToSupporter, resolveRefundRail } from "@/lib/payment/refund-payout";

type RefundAction = "request" | "approve" | "reject" | "complete" | "simulate";

export async function POST(request: Request, context: { params: Promise<{ pledgeId: string }> }) {
  try {
    const session = await auth();
    const user = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
    if (!user?.id) return NextResponse.json({ error: "Please log in." }, { status: 401 });

    const { pledgeId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const action = String(body.action || "") as RefundAction;
    const reason = String(body.reason || "");
    const evidence = cleanEvidence(body.evidence);
    // Tri-state: true/false is an explicit choice, undefined falls back to what the backer asked.
    const includeTip = typeof body.includeTip === "boolean" ? body.includeTip : undefined;
    const admin = isAdminActor(user);

    const pledge = await prisma.pledges.findUnique({
      where: { id: pledgeId },
      select: { id: true, userId: true },
    });
    if (!pledge) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (!admin && pledge.userId !== user.id) {
      return NextResponse.json({ error: "No permission for this order." }, { status: 403 });
    }

    if (action === "request") {
      const result = await requestRefund(pledgeId, reason, evidence, body.refundAccount, { includeTip });
      if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
      return NextResponse.json({
        success: true,
        status: result.status,
        message: "Refund request received. The money will reach the account in 1–2 business days after approval.",
      });
    }

    if (!admin) return NextResponse.json({ error: "Only admins handle refunds." }, { status: 403 });

    if (action === "reject") {
      const result = await rejectRefund(pledgeId, reason);
      if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
      return NextResponse.json({ success: true, status: result.status, message: "Refund request rejected." });
    }

    if (action === "approve" || action === "complete") {
      const note = reason || (action === "approve" ? "Admin approved the refund" : "Admin reversed the ledger");

      // With the SePay refund rail configured this button moves the money back to the paying
      // account; without it the refund stays ledger-only.
      if ((await resolveRefundRail()) !== "manual") {
        const payout = await payRefundToSupporter(pledgeId, { reason: note, includeTip });
        if (!payout.ok) {
          return NextResponse.json(
            { error: payout.error, code: payout.code, needs: "needs" in payout ? payout.needs : undefined },
            { status: payout.code === "conflict" || payout.code === "already-refunded" ? 409 : 400 },
          );
        }
        return NextResponse.json({
          success: true,
          status: payout.refundStatus,
          paidOut: true,
          amount: payout.amount,
          referenceId: payout.referenceId,
          message: "Refund sent through SePay back to the paying account.",
        });
      }

      if (action === "approve") {
        const result = await startManualRefund(pledgeId, note);
        if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
        return NextResponse.json({
          success: true,
          status: result.status,
          paidOut: false,
          message:
            "Refund approved. Transfer the money to the backer's account, then confirm the transfer to close the books.",
        });
      }

      const result = await completeRefund(pledgeId, note, {
        transferRef: String(body.transferRef || ""),
        fromProcessing: true,
        includeTip,
      });
      if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
      return NextResponse.json({
        success: true,
        status: result.status,
        paidOut: false,
        message: body.transferRef
          ? "Bank transfer confirmed and the ledger reversed."
          : "Ledger reversed. Add the transfer reference next time so the payment can be traced.",
      });
    }

    if (action === "simulate") {
      const result = await simulateRefund(pledgeId, reason, await isSimulationMode(), evidence, { includeTip });
      if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
      return NextResponse.json({
        success: true,
        status: result.status,
        simulated: true,
        message: "Refunded immediately. The money will reach the account in 1–2 days.",
      });
    }

    return NextResponse.json({ error: "Invalid refund action." }, { status: 400 });
  } catch (error) {
    console.error("[REFUND_ROUTE_ERROR]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Something went wrong while processing the refund." },
      { status: 500 }
    );
  }
}
