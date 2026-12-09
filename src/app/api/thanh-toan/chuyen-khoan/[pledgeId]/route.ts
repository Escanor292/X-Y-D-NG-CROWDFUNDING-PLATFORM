import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import {
  buildTransferContent,
  buildVietQrImageUrl,
  getEscrowBankAccount,
} from "@/lib/payment/escrow-account";
import { sumChargeAmounts } from "@/lib/payment/cart-group";
import { simulationApplies } from "@/lib/payment/simulate-checkout";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ pledgeId: string }> }
) {
  const { pledgeId } = await context.params;
  if (!pledgeId) {
    return NextResponse.json({ error: "Missing contribution code" }, { status: 400 });
  }

  const session = await auth();
  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
    select: {
      id: true,
      userId: true,
      email: true,
      amount: true,
      chargeAmount: true,
      totalAmount: true,
      status: true,
      paymentProvider: true,
      transferCode: true,
      checkoutGroupId: true,
      campaignId: true,
      campaigns: { select: { title: true, slug: true } },
    },
  });

  if (!pledge) {
    return NextResponse.json({ error: "Pledge not found" }, { status: 404 });
  }

  const email = session?.user?.email?.trim().toLowerCase();
  const owns =
    (session?.user?.id && pledge.userId === session.user.id) ||
    (email && pledge.email?.toLowerCase() === email);
  if (pledge.userId && !owns && (session?.user as { role?: string } | undefined)?.role !== "ADMIN") {
    return NextResponse.json({ error: "No permission to view this transfer" }, { status: 403 });
  }

  const escrow = await getEscrowBankAccount();
  const group = pledge.checkoutGroupId
    ? await prisma.pledges.findMany({
        where: { checkoutGroupId: pledge.checkoutGroupId, userId: pledge.userId },
        select: {
          id: true,
          status: true,
          chargeAmount: true,
          totalAmount: true,
          amount: true,
          quantity: true,
          transferCode: true,
          campaignId: true,
          rewards: { select: { title: true } },
          campaigns: { select: { title: true, slug: true } },
        },
        orderBy: { createdAt: "asc" },
      })
    : [];
  const grouped = group.length > 1;
  const coded = group.find((line) => line.transferCode)?.transferCode || pledge.transferCode;
  const content = coded
    ? coded.replace(/^TUTE/, "TUTE ")
    : buildTransferContent(pledge.checkoutGroupId || pledge.id);
  const amount = grouped
    ? sumChargeAmounts(group.map((line) => ({
        chargeAmount: line.chargeAmount || line.totalAmount || line.amount,
      })))
    : Number(pledge.chargeAmount || pledge.totalAmount || pledge.amount);
  const campaignIds = [...new Set(group.map((line) => line.campaignId).filter(Boolean))];
  const onlyCampaign = campaignIds.length === 1 ? group.find((line) => line.campaignId === campaignIds[0]) : null;
  const status = grouped
    ? (group.some((line) => line.status === "PENDING")
      ? "PENDING"
      : group.every((line) => line.status === "SUCCESS")
        ? "SUCCESS"
        : pledge.status)
    : pledge.status;

  const note = grouped
    ? "One bank transfer for the whole cart. Send the exact total and payment reference. Money goes to the escrow account: amounts tied to an open campaign are held until it closes; retail items ship after reconciliation."
    : pledge.campaignId
      ? "Money goes to an intermediary bank account and is not sent to the creator. The marketplace holds it until the campaign end date, then pays out or refunds. Hitting the goal early still runs until the deadline."
      : "Money goes to the marketplace's intermediary bank account. Orders not tied to a crowdfunding campaign are reconciled, then fulfilled — not under All-or-Nothing.";

  return NextResponse.json({
    pledgeId: pledge.id,
    status,
    amount,
    lineCount: grouped ? group.length : 1,
    lines: grouped
      ? group.map((line) => ({
          title: line.rewards?.title || "Products",
          quantity: line.quantity,
          amount: Math.round(Number(line.chargeAmount || line.totalAmount || line.amount)),
        }))
      : [],
    campaignTitle: grouped ? (onlyCampaign?.campaigns?.title || null) : (pledge.campaigns?.title || null),
    campaignSlug: grouped ? (onlyCampaign?.campaigns?.slug || null) : (pledge.campaigns?.slug || null),
    transfer: {
      ...escrow,
      content,
      qrUrl: buildVietQrImageUrl({ amount, addInfo: content, account: escrow }),
    },
    note,
    simulated: await simulationApplies(session?.user),
  });
}
