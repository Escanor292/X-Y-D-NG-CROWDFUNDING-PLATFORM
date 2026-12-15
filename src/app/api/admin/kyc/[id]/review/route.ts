import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { notificationService } from "@/services/db/notification.service";
import { normalizeRejectReason } from "@/lib/moderation/policy";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user || ((session.user as any).role !== "ADMIN" && !(session.user as any).isAdmin)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!(await userHasPermission(session?.user as any, "admin.users"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const adminId = (session.user as { id: string }).id;
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const action = body.action === "REJECT" ? "REJECT" : body.action === "APPROVE" ? "APPROVE" : null;
    const reason = normalizeRejectReason(body.reason);
    if (!action) return NextResponse.json({ error: "Action must be APPROVE or REJECT" }, { status: 400 });
    if (action === "REJECT" && !reason) return NextResponse.json({ error: "Enter a reason when rejecting the profile." }, { status: 400 });
    const current = await prisma.kyc_info.findUnique({
      where: { id },
      include: { users: { select: { id: true, role: true } } },
    });
    if (!current) return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    const updated = await prisma.kyc_info.update({
      where: { id },
      data: {
        verificationStatus: action === "APPROVE" ? "VERIFIED" : "REJECTED",
        verifiedAt: action === "APPROVE" ? new Date() : null,
        verifiedBy: adminId,
        rejectedReason: action === "REJECT" ? reason : null,
        updatedAt: new Date(),
      },
    });

    const subject = current.users;
    let promoted = false;
    if (subject?.role === "CREATOR_PENDING") {
      if (action === "APPROVE") {
        await prisma.users.update({
          where: { id: subject.id },
          data: { role: "CREATOR", approvedAt: new Date(), updatedAt: new Date() },
        });
        promoted = true;
      } else {
        await prisma.users.update({
          where: { id: subject.id },
          data: { role: "BACKER", updatedAt: new Date() },
        });
      }
    }

    await createAuditLog({
      userId: adminId,
      action: action === "APPROVE" ? "KYC_APPROVE" : "KYC_REJECT",
      entityType: "KYC",
      entityId: id,
      oldValue: { status: current.verificationStatus, role: subject?.role },
      newValue: {
        status: updated.verificationStatus,
        reason,
        role: action === "APPROVE" && promoted ? "CREATOR" : action === "REJECT" && subject?.role === "CREATOR_PENDING" ? "BACKER" : subject?.role,
      },
      reason: reason || null,
    });
    notificationService.send({
      userId: current.userId,
      type: action === "APPROVE" ? "KYC_APPROVED" : "KYC_REJECTED",
      title: action === "APPROVE"
        ? (promoted ? "Creator approved" : "Identity profile approved")
        : "Identity profile rejected",
      message: action === "APPROVE"
        ? (promoted
          ? "You are already a Creator. You can open a campaign and issue a VAT invoice when selling rewards."
          : "Admin verified the identity. Your limit has been raised.")
        : reason,
      payload: { href: action === "APPROVE" && promoted ? "/dashboard/creator" : "/upgrade" },
    });
    return NextResponse.json({
      success: true,
      status: updated.verificationStatus,
      role: promoted ? "CREATOR" : subject?.role,
    });
  } catch (error: any) {
    console.error("[ADMIN KYC REVIEW]", error);
    return NextResponse.json({ error: error.message || "Could not approve the profile" }, { status: 500 });
  }
}
