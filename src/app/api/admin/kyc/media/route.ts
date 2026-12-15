import { v2 as cloudinary } from "cloudinary";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { readIntegrationSettings } from "@/lib/integration-settings";
import { monitorSensitiveAccess } from "@/lib/compliance/alert";

/**
 * Issues a short-lived signed Cloudinary URL for private KYC media (`crowdfund-vn-kyc/*`).
 * Accessible only by Admins or the owner of the KYC record, and writes an audit log entry.
 */
export async function GET(request: NextRequest) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const publicId = (request.nextUrl.searchParams.get("publicId") || "").trim();
  if (!publicId || !publicId.startsWith("crowdfund-vn-kyc/")) {
    return NextResponse.json({ error: "Invalid KYC media reference" }, { status: 400 });
  }

  const isAdmin = user.role === "ADMIN" || user.isAdmin === true;
  if (isAdmin && !(await userHasPermission(user as any, "admin.users"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const safeOwnerId = String(user.id).replace(/[^a-zA-Z0-9_-]/g, "");
  const ownedByFolder = publicId.startsWith(`crowdfund-vn-kyc/${safeOwnerId}/`);
  if (!isAdmin && !ownedByFolder) {
    const owned = await prisma.kyc_info.findUnique({
      where: { userId: user.id },
      select: { idCardFrontImage: true, idCardBackImage: true, selfieImage: true },
    });
    const encoded = encodeURIComponent(publicId);
    const matches =
      owned &&
      [owned.idCardFrontImage, owned.idCardBackImage, owned.selfieImage].some(
        (u) => typeof u === "string" && (u.includes(publicId) || u.includes(encoded)),
      );
    if (!matches) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const settings = await readIntegrationSettings();
  if (!settings.cloudinaryCloudName || !settings.cloudinaryApiKey || !settings.cloudinaryApiSecret) {
    return NextResponse.json({ error: "Media storage not configured" }, { status: 503 });
  }

  cloudinary.config({
    cloud_name: settings.cloudinaryCloudName,
    api_key: settings.cloudinaryApiKey,
    api_secret: settings.cloudinaryApiSecret,
  });

  const expiresAt = Math.floor(Date.now() / 1000) + 600; // 10 minutes
  const signedUrl = cloudinary.url(publicId, {
    type: "authenticated",
    sign_url: true,
    secure: true,
    expires_at: expiresAt,
  });

  void prisma.activity_logs_v2
    .create({
      data: {
        userId: user.id,
        action: isAdmin ? "ADMIN_VIEW_KYC_MEDIA" : "OWNER_VIEW_KYC_MEDIA",
        entityType: "kyc_media",
        entityId: publicId.slice(0, 120),
        details: `Issued 10-minute signed URL for ${publicId}`,
      },
    })
    .catch(() => undefined);

  if (isAdmin) {
    void monitorSensitiveAccess({ actorId: user.id, resource: "kyc_media" });
  }

  return NextResponse.redirect(signedUrl, {
    status: 302,
    headers: { "Cache-Control": "no-store" },
  });
}
