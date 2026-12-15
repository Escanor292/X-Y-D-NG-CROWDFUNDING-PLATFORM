import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { hoursWaiting, isSlaOverdue } from "@/lib/moderation/policy";
import { decryptField } from "@/lib/compliance/field-crypto";
import { monitorSensitiveAccess } from "@/lib/compliance/alert";

function maskId(value?: string | null) {
  if (!value) return null;
  if (value.length <= 4) return "****";
  return `${"*".repeat(Math.max(0, value.length - 4))}${value.slice(-4)}`;
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user || ((session.user as any).role !== "ADMIN" && !(session.user as any).isAdmin)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!(await userHasPermission(session?.user as any, "admin.users"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const now = new Date();
    const rows = await prisma.kyc_info.findMany({
      orderBy: { updatedAt: "desc" },
      take: 200,
      include: { users: { select: { id: true, email: true, name: true, role: true } } },
    });
    const adminId = (session.user as { id?: string }).id || null;
    void prisma.activity_logs_v2
      .create({
        data: {
          userId: adminId,
          action: "ADMIN_VIEW_KYC_LIST",
          entityType: "kyc_info",
          entityId: "batch",
          details: `Admin viewed ${rows.length} KYC records`,
        },
      })
      .catch(() => undefined);
    void monitorSensitiveAccess({ actorId: adminId, resource: "kyc_list", count: rows.length });
    return NextResponse.json({
      items: rows.map((row) => ({
        id: row.id,
        userId: row.userId,
        fullName: row.fullName,
        idCardType: row.idCardType,
        idCardMasked: maskId(decryptField(row.idCardNumber, "kyc-id")),
        status: row.verificationStatus,
        riskLevel: row.riskLevel,
        rejectedReason: row.rejectedReason,
        verifiedAt: row.verifiedAt,
        idCardFrontImage: row.idCardFrontImage,
        idCardBackImage: row.idCardBackImage,
        user: row.users,
        updatedAt: row.updatedAt,
        createdAt: row.createdAt,
        slaOverdue: row.verificationStatus === "PENDING" && isSlaOverdue(row.createdAt, 24, now),
        slaHours: hoursWaiting(row.createdAt, now),
      })),
    });
  } catch (error: any) {
    console.error("[ADMIN KYC LIST]", error);
    return NextResponse.json({ error: error.message || "Could not load KYC profile" }, { status: 500 });
  }
}
