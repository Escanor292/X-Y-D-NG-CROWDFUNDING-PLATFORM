import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { decryptField } from "@/lib/compliance/field-crypto";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();

    if (!session || !session.user?.email) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const user = await prisma.users.findUnique({
      where: { email: session.user.email },
      include: {
        kyc_info: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Remove sensitive data & decrypt owner-readable fields transparently
    const { password, ...userData } = user;

    return NextResponse.json({
      ...userData,
      bankAccount: userData.bankAccount ? decryptField(userData.bankAccount, "user-bank") : userData.bankAccount,
      idCard: userData.idCard ? decryptField(userData.idCard, "kyc-id") : userData.idCard,
      kyc_info: userData.kyc_info
        ? {
            ...userData.kyc_info,
            idCardNumber: decryptField(userData.kyc_info.idCardNumber, "kyc-id"),
          }
        : null,
    });
  } catch (error) {
    console.error("[GET /api/user/profile]", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
