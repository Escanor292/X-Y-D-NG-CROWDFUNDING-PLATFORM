import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Decimal } from "@prisma/client/runtime/library";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
  if (!user?.id) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const { id } = await context.params;
  const project = await prisma.projects.findUnique({ where: { id }, select: { creatorId: true } });
  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });
  const isAdmin = user.role === "ADMIN" || user.isAdmin === true;
  if (project.creatorId !== user.id && !isAdmin) return NextResponse.json({ error: "No permission" }, { status: 403 });
  const body = await request.json().catch(() => null);
  const memberAccess = body?.memberAccess === "MEMBERS" ? "MEMBERS" : "PUBLIC";
  const raw = body?.memberMinAmount;
  const memberMinAmount = raw === null || raw === "" || raw === undefined ? null : Number(raw);
  if (memberMinAmount !== null && (!Number.isFinite(memberMinAmount) || memberMinAmount < 0)) {
    return NextResponse.json({ error: "Invalid minimum amount" }, { status: 400 });
  }
  await prisma.projects.update({
    where: { id },
    data: { memberAccess, memberMinAmount: memberMinAmount === null ? null : new Decimal(memberMinAmount) },
  });
  return NextResponse.json({ ok: true });
}
