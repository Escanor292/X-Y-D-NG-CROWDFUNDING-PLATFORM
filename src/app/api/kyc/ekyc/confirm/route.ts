import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { executeRaw } from "@/lib/sql/raw";
import { createAuditLog } from "@/lib/audit";
import { validateIDCard } from "@/lib/kyc";
import { notificationService } from "@/services/db/notification.service";
import { getEkycSession } from "@/lib/ekyc/session-store";
import { verifyNationalId } from "@/lib/ekyc/national";
import { getEkycPassScore, type IdCardType, type OcrFields } from "@/lib/ekyc/types";
import { readIntegrationSettings } from "@/lib/integration-settings";
import { encryptDeterministicField } from "@/lib/compliance/field-crypto";
import { ekycDisabledResponse, isEkycEnabled } from "@/lib/platform-settings";
import { storedAddress } from "@/lib/vn-address";

function changed(raw: OcrFields, next: OcrFields) {
  return ["fullName", "idCardNumber", "idCardType", "dateOfBirth", "idCardIssueDate", "idCardIssuePlace", "placeOfBirth", "permanentAddress"]
    .some((k) => String((raw as any)[k] || "") !== String((next as any)[k] || ""));
}
function parseDate(value?: string | null) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!(await isEkycEnabled())) {
      return NextResponse.json(ekycDisabledResponse(), { status: 403 });
    }
    const userId = (session.user as { id: string }).id;
    const body = await request.json();
    const { sessionId, fields, frontImageUrl, backImageUrl, selfieImageUrl, currentAddress, chipDg1, vneidCode } = body || {};
    if (!sessionId || !fields?.fullName || !fields?.idCardNumber || !fields?.idCardType) {
      return NextResponse.json({ error: "Missing eKYC confirmation details." }, { status: 400 });
    }
    const rec = await getEkycSession(sessionId, userId);
    if (!rec?.analyze) return NextResponse.json({ error: "eKYC session expired or not yet analyzed." }, { status: 410 });
    const idCardType = fields.idCardType as IdCardType;
    if (!validateIDCard(fields.idCardNumber, idCardType)) {
      return NextResponse.json({ error: "ID number format is invalid." }, { status: 400 });
    }
    const encryptedIdCard = encryptDeterministicField(fields.idCardNumber, "kyc-id");
    const existing = await prisma.kyc_info.findFirst({ where: { idCardNumber: { in: [encryptedIdCard, fields.idCardNumber] }, NOT: { userId } } });
    if (existing) return NextResponse.json({ error: "This ID number is already registered to another account." }, { status: 400 });
    const permanent = storedAddress(fields.permanentAddress, "Permanent address");
    if (!permanent.ok) return NextResponse.json({ error: permanent.error }, { status: 400 });
    const current = storedAddress(currentAddress || fields.permanentAddress, "Current address");
    if (!current.ok) return NextResponse.json({ error: current.error }, { status: 400 });

    const ocrEdited = changed(rec.analyze.ocr, fields);
    const national = await verifyNationalId({
      idCardNumber: fields.idCardNumber,
      fullName: fields.fullName,
      dateOfBirth: fields.dateOfBirth,
      chipDg1: chipDg1 || null,
      vneidCode: vneidCode || null,
    });
    const settings = await readIntegrationSettings();
    const autoVerify = settings.ekycAutoVerify;
    let status: "VERIFIED" | "PENDING" | "REJECTED" = "PENDING";
    let rejectedReason: string | null = null;
    if (rec.analyze.verdict === "FAIL" || !rec.analyze.livenessPassed || national.status === "FAIL") {
      status = "REJECTED";
      rejectedReason = national.status === "FAIL" ? national.message : "Liveness failed, or the face match is too low.";
    } else if (
      autoVerify &&
      rec.analyze.verdict === "PASS" &&
      !ocrEdited &&
      rec.analyze.faceMatchScore >= (await getEkycPassScore()) &&
      national.status !== "REVIEW"
    ) {
      status = "VERIFIED";
    }

    const payload = {
      fullName: fields.fullName,
      idCardNumber: encryptedIdCard,
      idCardType,
      idCardFrontImage: frontImageUrl || null,
      idCardBackImage: backImageUrl || null,
      idCardIssueDate: parseDate(fields.idCardIssueDate),
      idCardIssuePlace: fields.idCardIssuePlace || null,
      dateOfBirth: parseDate(fields.dateOfBirth),
      placeOfBirth: fields.placeOfBirth || null,
      permanentAddress: permanent.line,
      currentAddress: current.line,
      verificationStatus: status,
      verifiedAt: status === "VERIFIED" ? new Date() : null,
      verifiedBy: status === "VERIFIED" ? (national.status === "PASS" ? "EKYC+P2" : "EKYC") : null,
      rejectedReason,
      riskLevel: ocrEdited || rec.analyze.verdict === "REVIEW" || national.status === "REVIEW" ? "MEDIUM" : "LOW",
      updatedAt: new Date(),
    } as const;

    const kyc = await prisma.kyc_info.upsert({
      where: { userId },
      update: payload,
      create: { id: crypto.randomUUID(), userId, ...payload },
    });

    const method = chipDg1 || vneidCode ? "HYBRID" : "EKYC";
    const meta = {
      provider: rec.analyze.provider,
      sessionId,
      livenessScore: rec.analyze.livenessScore,
      faceMatchScore: rec.analyze.faceMatchScore,
      livenessPassed: rec.analyze.livenessPassed,
      ocrEdited,
      ocrRaw: rec.analyze.ocr,
      verdict: rec.analyze.verdict,
      method,
      quality: rec.analyze.quality,
      confirmedAt: new Date().toISOString(),
      national: national.status,
    };
    try {
      await executeRaw(
        `UPDATE "kyc_info" SET "selfieImage" = $1, "consentAt" = $2, "ekycMeta" = $3::jsonb WHERE "userId" = $4`,
        selfieImageUrl || null,
        new Date(rec.consentAt),
        JSON.stringify(meta),
        userId,
      );
    } catch (metaErr) {
      console.warn("[EKYC META PERSIST]", metaErr);
    }

    try {
      await createAuditLog({
        userId,
        action: "KYC_SUBMIT",
        entityType: "KYC",
        entityId: kyc.id,
        newValue: {
          status,
          provider: rec.analyze.provider,
          ocrEdited,
          faceMatchScore: rec.analyze.faceMatchScore,
          national: national.status,
          sessionId,
        },
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      });
    } catch (auditErr) {
      console.warn("[EKYC AUDIT]", auditErr);
    }

    const href = { href: "/kyc" };
    if (status === "VERIFIED") {
      notificationService.send({ userId, type: "KYC_APPROVED", title: "Identity verified", message: "eKYC profile confirmed. Limit increased.", payload: href });
    } else if (status === "REJECTED") {
      notificationService.send({ userId, type: "KYC_REJECTED", title: "eKYC failed", message: rejectedReason || "Please retake the photo.", payload: href });
    } else {
      notificationService.send({ userId, type: "SYSTEM", title: "eKYC profile pending review", message: "Admin will review afterward.", payload: href });
    }

    return NextResponse.json({ success: true, status, ocrEdited, national, kyc: { id: kyc.id, status } });
  } catch (error: any) {
    console.error("[EKYC CONFIRM]", error);
    return NextResponse.json({ error: error.message || "eKYC confirmation failed" }, { status: 500 });
  }
}
