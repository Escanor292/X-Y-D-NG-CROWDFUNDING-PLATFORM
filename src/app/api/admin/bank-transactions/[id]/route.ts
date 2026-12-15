import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

function isAdmin(user: { role?: string; isAdmin?: boolean } | undefined) {
  return !!user && (user.role === "ADMIN" || user.isAdmin === true);
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const user = session?.user as { role?: string; isAdmin?: boolean } | undefined;
  if (!isAdmin(user)) return NextResponse.json({ error: "No permission" }, { status: 403 });
  if (!(await userHasPermission(user as any, "admin.finance"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  if (body.reviewStatus !== "REVIEWED" && body.reviewStatus !== "OPEN") {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }
  const row = await prisma.bank_transactions.update({
    where: { id },
    data: { reviewStatus: body.reviewStatus },
  });
  return NextResponse.json({ id: row.id, reviewStatus: row.reviewStatus });
}
