import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { permissionDenied, userHasPermission } from "@/lib/permissions";
import { storedAddress } from "@/lib/vn-address";
import { encryptDeterministicField, encryptField } from "@/lib/compliance/field-crypto";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || !session.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const user = await prisma.users.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
    if (user.role === "CREATOR" || user.role === "ADMIN") {
      return NextResponse.json({ error: "This account is already a Creator" }, { status: 403 });
    }
    if (user.role !== "BACKER" && user.role !== "CREATOR_PENDING") {
      return NextResponse.json({ error: "Only Backer accounts can upgrade" }, { status: 403 });
    }
    if (!(await userHasPermission(user, "kyc.submit"))) {
      return NextResponse.json(permissionDenied("This account cannot submit an upgrade application."), { status: 403 });
    }
    const data = await req.json();
    const { type, ...formData } = data;
    const isOrg = type === "organization" || user.isOrganization;
    const existingKyc = await prisma.kyc_info.findUnique({ where: { userId: user.id } });
    const fullName = formData.fullName || existingKyc?.fullName;
    const idCardNumber = formData.idCardNumber || existingKyc?.idCardNumber;
    const idCardFrontImage = formData.idCardFrontImage || existingKyc?.idCardFrontImage;
    const idCardBackImage = formData.idCardBackImage || existingKyc?.idCardBackImage;
    if (!fullName || !idCardNumber) {
      return NextResponse.json({ error: "Missing full name or ID number" }, { status: 400 });
    }
    if (!idCardFrontImage || !idCardBackImage) {
      return NextResponse.json({ error: "Can anh CCCD mat truoc va mat sau" }, { status: 400 });
    }
    if (isOrg && !formData.taxCode && !formData.businessLicense && !user.businessLicense) {
      return NextResponse.json({ error: "A business needs a tax ID or a business registration certificate" }, { status: 400 });
    }
    const company = storedAddress(formData.companyAddress, "Registered address");
    if (!company.ok) return NextResponse.json({ error: company.error }, { status: 400 });
    const permanent = storedAddress(formData.permanentAddress, "Permanent address");
    if (!permanent.ok) return NextResponse.json({ error: permanent.error }, { status: 400 });
    const current = storedAddress(formData.currentAddress, "Current address");
    if (!current.ok) return NextResponse.json({ error: current.error }, { status: 400 });
    const keepVerified = existingKyc?.verificationStatus === "VERIFIED";
    const nextRole = keepVerified ? "CREATOR" : "CREATOR_PENDING";
    const encryptedIdCard = encryptDeterministicField(idCardNumber, "kyc-id");
    const encryptedBankAccount = formData.bankAccount ? encryptField(formData.bankAccount, "user-bank") : formData.bankAccount;
    await prisma.users.update({
      where: { id: user.id },
      data: {
        displayName: formData.displayName || formData.companyName || user.name,
        bio: formData.bio,
        website: formData.website,
        phone: formData.phone,
        bankAccount: encryptedBankAccount,
        bankName: formData.bankName,
        isOrganization: isOrg,
        businessLicense: formData.businessLicense || formData.taxCode || user.businessLicense,
        role: nextRole,
        approvedAt: keepVerified ? new Date() : user.approvedAt,
        idCard: encryptedIdCard || user.idCard,
        shippingAddress: current.line || company.line || user.shippingAddress,
        updatedAt: new Date(),
      },
    });
    const kycData: any = {
      fullName,
      idCardNumber: encryptedIdCard,
      idCardType: formData.idCardType || existingKyc?.idCardType || "CCCD",
      idCardFrontImage,
      idCardBackImage,
      idCardIssueDate: formData.idCardIssueDate ? new Date(formData.idCardIssueDate) : existingKyc?.idCardIssueDate || null,
      idCardIssuePlace: formData.idCardIssuePlace || existingKyc?.idCardIssuePlace || null,
      dateOfBirth: formData.dateOfBirth ? new Date(formData.dateOfBirth) : existingKyc?.dateOfBirth || null,
      permanentAddress: permanent.line || company.line || existingKyc?.permanentAddress || null,
      currentAddress: current.line || company.line || existingKyc?.currentAddress || null,
      occupation: isOrg
        ? `ORG:${formData.taxCode || formData.companyName || ""}`
        : (formData.taxCode ? `MST:${formData.taxCode}` : formData.occupation || existingKyc?.occupation || null),
      verificationStatus: keepVerified ? "VERIFIED" : existingKyc?.verificationStatus || "PENDING",
      verifiedAt: keepVerified ? existingKyc?.verifiedAt : existingKyc?.verifiedAt || null,
      verifiedBy: keepVerified ? existingKyc?.verifiedBy : existingKyc?.verifiedBy || null,
      updatedAt: new Date(),
    };
    await prisma.kyc_info.upsert({
      where: { userId: user.id },
      update: kycData,
      create: { id: crypto.randomUUID(), userId: user.id, ...kycData },
    });
    await prisma.audit_logs.create({
      data: {
        id: crypto.randomUUID(),
        userId: user.id,
        action: "CREATE",
        entityType: "USER",
        entityId: user.id,
        changes: JSON.stringify({
          action: "upgrade_creator_request",
          type: isOrg ? "organization" : "individual",
          role: nextRole,
        }),
      },
    });
    return NextResponse.json({
      success: true,
      role: nextRole,
      message: keepVerified
        ? "Profile activated as Creator"
        : "Upgrade request sent",
    });
  } catch (error) {
    console.error("[POST /api/user/upgrade-creator]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
