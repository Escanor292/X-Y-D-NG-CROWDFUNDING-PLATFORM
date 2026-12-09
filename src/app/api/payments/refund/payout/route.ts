import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { isAdminActor } from "@/lib/payment/simulate-checkout";
import { payRefundToSupporter, resolveRefundRail, resumeRefundPayout } from "@/lib/payment/refund-payout";
import { refundableAmount, settledRefundAmount } from "@/lib/payment/refund-amount";
import { loadRefundTipChoice } from "@/lib/payment/refund-account";

/**
 * Admin refund through SePay.
 *
 * GET  ?pledgeId=...  preview: refund state, amount, rail
 * POST { pledgeId, action: "pay" | "resume", reason? }
 *
 * "pay" sends the money back to the paying account and then reverses the ledger; "resume"
 * finishes a refund that was interrupted after SePay already accepted it.
 */
const payoutSchema = z.object({
  pledgeId: z.string().min(1),
  action: z.enum(["pay", "resume"]).default("pay"),
  reason: z.string().max(240).optional(),
  includeTip: z.boolean().optional(),
});

async function requireAdmin() {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
  if (!user?.id) return { error: NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 }) };
  if (!isAdminActor(user)) return { error: NextResponse.json({ error: "Chỉ quản trị viên xử lý hoàn tiền." }, { status: 403 }) };
  return { user };
}

export async function GET(request: Request) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const pledgeId = new URL(request.url).searchParams.get("pledgeId");
  if (!pledgeId) return NextResponse.json({ error: "Thiếu pledgeId" }, { status: 400 });

  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
    select: {
      id: true,
      status: true,
      refundStatus: true,
      refundAmount: true,
      accountingAmount: true,
      amount: true,
      totalAmount: true,
      shippingFee: true,
      isCashOnDelivery: true,
      handedToCarrierAt: true,
      fulfillmentStatus: true,
      accountingReversedAt: true,
    },
  });
  if (!pledge) return NextResponse.json({ error: "Không tìm thấy đơn hàng" }, { status: 404 });

  const rail = await resolveRefundRail();
  return NextResponse.json({
    rail,
    configured: rail !== "manual",
    pledgeId: pledge.id,
    status: pledge.status,
    refundStatus: pledge.refundStatus,
    amount: Math.round(
      settledRefundAmount(pledge) ??
        refundableAmount(pledge, { includeTip: await loadRefundTipChoice(pledge.id) }),
    ),
  });
}

export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = payoutSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" }, { status: 400 });
  }
  const { pledgeId, action, reason } = parsed.data;

  const includeTip = parsed.data.includeTip === true;
  const result =
    action === "resume"
      ? await resumeRefundPayout(pledgeId, { includeTip })
      : await payRefundToSupporter(pledgeId, { reason, includeTip });

  if (result.ok) return NextResponse.json(result);

  const status =
    result.code === "not-configured"
      ? 503
      : result.code === "not-found"
        ? 404
        : result.code === "conflict" || result.code === "already-refunded"
          ? 409
          : 400;
  return NextResponse.json({ error: result.error, code: result.code }, { status });
}
