import { NextRequest, NextResponse } from "next/server";
import { storedAddress } from "@/lib/vn-address";
import { encryptDeterministicField } from "@/lib/compliance/field-crypto";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { createAuditLog } from "@/lib/audit";
import { validateIDCard } from "@/lib/kyc";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const body = await request.json();

    const {
      fullName,
      idCardNumber,
      idCardType,
      idCardFrontImage,
      idCardBackImage,
      idCardIssueDate,
      idCardIssuePlace,
      dateOfBirth,
      placeOfBirth,
      permanentAddress,
      currentAddress,
      occupation,
      monthlyIncome,
    } = body;

    if (!fullName || !idCardNumber || !idCardType) {
      return NextResponse.json(
        { error: "Missing full name or ID document." },
        { status: 400 }
      );
    }

    if (!idCardFrontImage || !idCardBackImage) {
      return NextResponse.json(
        { error: "P0 requires front and back photos of the ID card." },
        { status: 400 }
      );
    }

    if (!validateIDCard(idCardNumber, idCardType)) {
      return NextResponse.json(
        { error: "ID number format is invalid." },
        { status: 400 }
      );
    }

    const permanent = storedAddress(permanentAddress, "Permanent address");
    if (!permanent.ok) return NextResponse.json({ error: permanent.error }, { status: 400 });
    const current = storedAddress(currentAddress, "Current address");
    if (!current.ok) return NextResponse.json({ error: current.error }, { status: 400 });

    const encryptedIdCard = encryptDeterministicField(idCardNumber, "kyc-id");
    const existing = await prisma.kyc_info.findFirst({
      where: {
        idCardNumber: { in: [encryptedIdCard, idCardNumber] },
        NOT: { userId },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "This ID number is already registered to another account." },
        { status: 400 }
      );
    }

    const kyc = await prisma.kyc_info.upsert({
      where: { userId },
      create: {
        id: crypto.randomUUID(),
        userId,
        fullName,
        idCardNumber: encryptedIdCard,
        idCardType,
        idCardFrontImage,
        idCardBackImage,
        idCardIssueDate: idCardIssueDate ? new Date(idCardIssueDate) : null,
        idCardIssuePlace,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        placeOfBirth,
        permanentAddress: permanent.line,
        currentAddress: current.line,
        occupation,
        monthlyIncome,
        verificationStatus: "PENDING",
        updatedAt: new Date(),
      },
      update: {
        fullName,
        idCardNumber: encryptedIdCard,
        idCardType,
        idCardFrontImage,
        idCardBackImage,
        idCardIssueDate: idCardIssueDate ? new Date(idCardIssueDate) : null,
        idCardIssuePlace,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        placeOfBirth,
        permanentAddress: permanent.line,
        currentAddress: current.line,
        occupation,
        monthlyIncome,
        verificationStatus: "PENDING",
      },
    });

    try {
      await createAuditLog({
        userId,
        action: "KYC_SUBMIT",
        entityType: "KYC",
        entityId: kyc.id,
        newValue: { idCardMasked: `****${String(idCardNumber).slice(-4)}`, idCardType, method: "MANUAL" },
        ipAddress: request.headers.get("x-forwarded-for") || null,
        userAgent: request.headers.get("user-agent") || null,
      });
    } catch (auditErr) {
      console.warn("[KYC SUBMIT AUDIT]", auditErr);
    }

    return NextResponse.json({
      success: true,
      message: "Manual KYC submitted. Waiting for admin approval.",
      kyc: {
        id: kyc.id,
        status: kyc.verificationStatus,
      },
    });
  } catch (error: any) {
    console.error("[KYC SUBMIT ERROR]", error);
    return NextResponse.json(
      { error: error.message || "Failed to submit KYC" },
      { status: 500 }
    );
  }
}
