import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { decryptField } from "@/lib/compliance/field-crypto";
import { isSimulationMode } from "@/lib/platform-settings";
import { getCreatorPayoutOverview } from "@/lib/payout/payout-service";

export async function GET() {
  const session = await auth();
  const userId = (session?.user as any)?.id;
  if (!session?.user || !userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isSim = await isSimulationMode();

  // 1. Load the user's bank account from the database
  const dbUser = await prisma.users.findUnique({
    where: { id: userId },
    select: { name: true, bankAccount: true, bankName: true },
  });

  // 2. Compute the balance from all of the creator's real pledges (do NOT take: 20, that would skew the total)
  const pledges = await prisma.pledges.findMany({
    where: {
      status: "SUCCESS",
      OR: [
        { campaigns: { creatorId: userId } },
        { rewards: { projects: { creatorId: userId } } },
        { rewards: { campaigns: { creatorId: userId } } },
      ],
    },
    select: {
      id: true,
      amount: true,
      chargeAmount: true,
      accountingAmount: true,
      createdAt: true,
      status: true,
      fulfillmentStatus: true,
    },
    orderBy: { createdAt: "desc" },
  });

  // This page is read-only: show exactly what the payout queue would pay, never a gross figure.
  const overview = await getCreatorPayoutOverview(userId);
  const totalRevenue = overview.balance.netEarned;

  // 3. Load real withdrawal orders from bank_transactions
  const withdrawals = await prisma.bank_transactions.findMany({
    where: {
      OR: [
        { content: { contains: userId } },
        { rawPayload: { contains: `"userId":"${userId}"` } },
        { rawPayload: { contains: userId } },
      ],
      outcome: {
        in: [
          "PAYOUT_PENDING",
          "PAYOUT_APPROVED",
          "PAYOUT_COMPLETED",
          "WITHDRAWAL_PENDING",
          "WITHDRAWAL_COMPLETED",
        ],
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const totalWithdrawn = overview.balance.totalPaid;
  const pendingEscrow = overview.balance.heldInEscrow;
  const availableBalance = overview.balance.withdrawable;

  // 4. Shape the real transaction list from pledges and withdrawals
  const transactions = [
    ...pledges.slice(0, 20).map((p) => {
      const isReleased = Number(p.accountingAmount) > 0;
      return {
        id: p.id,
        type: isReleased ? "CREDIT" : "ESCROW_HOLD",
        amount: Number(p.amount),
        description: isReleased
          ? `Order revenue #${p.id.slice(0, 8)} (escrow released)`
          : `Order #${p.id.slice(0, 8)} is held to protect the buyer`,
        createdAt: p.createdAt.toISOString(),
        status: isReleased ? "COMPLETED" : "HOLD",
        referenceCode: p.id.slice(0, 8),
      };
    }),
    ...withdrawals.map((w) => ({
      id: w.id,
      type: "PAYOUT",
      amount: -Number(w.amount),
      description: w.content || `Withdrawal to a bank account`,
      createdAt: w.createdAt.toISOString(),
      status: w.outcome === "PAYOUT_COMPLETED" || w.reviewStatus === "APPROVED" ? "COMPLETED" : "PENDING",
      referenceCode: w.referenceCode || w.sepayId,
    })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // 5. Shape the withdrawal request list from the database
  const payoutRequests = withdrawals.map((w) => {
    let meta: any = {};
    try {
      meta = w.rawPayload ? JSON.parse(w.rawPayload) : {};
    } catch {}
    return {
      id: w.id,
      requestCode: w.referenceCode || w.sepayId,
      amount: Number(w.amount),
      bankName: meta.bankCode || dbUser?.bankName || "Bank",
      bankAccount: meta.accountNumber || (dbUser?.bankAccount ? decryptField(dbUser.bankAccount, "user-bank") : "") || "Not updated",
      accountName: meta.accountName || dbUser?.name || session.user?.name || "Not updated",
      status: w.outcome === "PAYOUT_COMPLETED" || w.reviewStatus === "APPROVED" ? "APPROVED" : "PENDING",
      createdAt: w.createdAt.toISOString(),
      isSimulated: meta.isSimulated ?? isSim,
    };
  });

  return NextResponse.json({
    ok: true,
    data: {
      availableBalance,
      pendingEscrow,
      totalWithdrawn,
      totalRevenue,
      bankAccountName: dbUser?.name || session.user?.name || "Not updated",
      bankAccountNumber: (dbUser?.bankAccount ? decryptField(dbUser.bankAccount, "user-bank") : "") || "Not updated",
      bankCode: dbUser?.bankName || "Not updated",
      isSimulation: isSim,
      transactions,
      payoutRequests,
    },
  });
}
