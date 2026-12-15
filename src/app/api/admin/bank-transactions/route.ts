import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

function isAdmin(user: { role?: string; isAdmin?: boolean } | undefined) {
  return !!user && (user.role === "ADMIN" || user.isAdmin === true);
}

export async function GET(request: Request) {
  const session = await auth();
  const user = session?.user as { role?: string; isAdmin?: boolean } | undefined;
  if (!isAdmin(user)) return NextResponse.json({ error: "No permission" }, { status: 403 });
  if (!(await userHasPermission(user as any, "admin.finance"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const review = new URL(request.url).searchParams.get("review");
  const rows = await prisma.bank_transactions.findMany({
    where: review ? { reviewStatus: review } : { reviewStatus: "OPEN" },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json({
    transactions: rows.map((row) => ({
      id: row.id,
      sepayId: row.sepayId,
      amount: Number(row.amount),
      expectedAmount: row.expectedAmount == null ? null : Number(row.expectedAmount),
      content: row.content,
      transferCode: row.transferCode,
      pledgeId: row.pledgeId,
      checkoutGroupId: row.checkoutGroupId,
      outcome: row.outcome,
      reviewStatus: row.reviewStatus,
      createdAt: row.createdAt,
    })),
  });
}
