import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { notificationService } from "@/services/db/notification.service";

function isAdmin(user: { role?: string; isAdmin?: boolean; id?: string } | undefined) {
  return !!user && (user.role === "ADMIN" || user.isAdmin === true);
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const actor = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
  if (!isAdmin(actor) || !actor?.id) return NextResponse.json({ error: "No permission" }, { status: 403 });
  if (!(await userHasPermission(actor as any, "admin.users"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const decision = body?.status === "VERIFIED" || body?.status === "REJECTED" ? body.status : null;
  if (!decision) return NextResponse.json({ error: "Choose approve or reject" }, { status: 400 });
  const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 400) : "";
  if (decision === "REJECTED" && !reason) {
    return NextResponse.json({ error: "A rejection reason is required" }, { status: 400 });
  }
  const current = await prisma.credentials.findUnique({ where: { id }, select: { userId: true, title: true, status: true } });
  if (!current || current.status !== "PENDING") {
    return NextResponse.json({ error: "Profile is no longer pending review" }, { status: 409 });
  }
  const updated = await prisma.credentials.updateMany({
    where: { id, status: "PENDING" },
    data: {
      status: decision,
      reviewedAt: new Date(),
      reviewedBy: actor.id,
      rejectedReason: decision === "REJECTED" ? reason : null,
      updatedAt: new Date(),
    },
  });
  if (updated.count !== 1) return NextResponse.json({ error: "Profile was just processed" }, { status: 409 });
  notificationService.send({
    userId: current.userId,
    type: decision === "VERIFIED" ? "KYC_APPROVED" : "KYC_REJECTED",
    title: decision === "VERIFIED" ? "Credential verified" : "Credential not approved",
    message: decision === "VERIFIED" ? `${current.title} is now visible on your profile.` : reason,
    payload: { href: "/dashboard/bang-cap" },
  });
  return NextResponse.json({ ok: true });
}
