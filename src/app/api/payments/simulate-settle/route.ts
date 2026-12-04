import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isAdminActor, simulatePaidPledges, simulationApplies } from "@/lib/payment/simulate-checkout";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user || !isAdminActor(session.user)) {
    return NextResponse.json({ error: "Only admins can confirm simulated payments" }, { status: 403 });
  }
  if (!await simulationApplies(session.user)) {
    return NextResponse.json({ error: "Turn on simulation in admin" }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  const pledgeId = typeof body?.pledgeId === "string" ? body.pledgeId.trim() : "";
  if (!pledgeId) return NextResponse.json({ error: "Missing order" }, { status: 400 });

  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
    select: { id: true, status: true, checkoutGroupId: true, transactionId: true },
  });
  if (!pledge) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const pending = pledge.checkoutGroupId
    ? await prisma.pledges.findMany({
      where: { checkoutGroupId: pledge.checkoutGroupId, status: "PENDING" },
      select: { id: true },
      orderBy: { id: "asc" },
    })
    : pledge.status === "PENDING"
      ? [{ id: pledge.id }]
      : [];

  if (!pending.length) {
    return NextResponse.json({
      ok: true,
      alreadyPaid: true,
      confirmationUrl: `/payment-success?status=success&ref=${encodeURIComponent(pledge.transactionId)}`,
    });
  }

  const sim = await simulatePaidPledges(pending.map((row) => row.id), session.user.id || null);
  if (!sim.ok) return NextResponse.json({ error: "Could not record the simulated payment" }, { status: 409 });
  return NextResponse.json({ ok: true, confirmationUrl: sim.confirmationUrl });
}
