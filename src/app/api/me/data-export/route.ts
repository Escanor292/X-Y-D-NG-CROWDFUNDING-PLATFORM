import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listUserConsents } from "@/lib/compliance/consent";
import { listUserDsrRequests, recordDsrRequest } from "@/lib/compliance/dsr";
import { listSavedAccounts } from "@/lib/payment/saved-accounts";

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function GET() {
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401, headers: NO_STORE });
  }

  const [user, addresses, kyc, pledges, savedAccounts, consents, dsrRequests] = await Promise.all([
    prisma.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        displayName: true,
        phone: true,
        role: true,
        isOrganization: true,
        location: true,
        website: true,
        bio: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.user_addresses.findMany({ where: { userId } }),
    prisma.kyc_info.findUnique({
      where: { userId },
      select: {
        fullName: true,
        idCardType: true,
        verificationStatus: true,
        consentAt: true,
        verifiedAt: true,
        createdAt: true,
      },
    }),
    prisma.pledges.findMany({
      where: { userId },
      select: {
        id: true,
        transactionId: true,
        amount: true,
        totalAmount: true,
        status: true,
        paymentProvider: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
    listSavedAccounts(userId),
    listUserConsents(userId),
    listUserDsrRequests(userId),
  ]);

  await recordDsrRequest({
    userId,
    type: "EXPORT",
    status: "COMPLETED",
    reason: "Tải bản sao dữ liệu cá nhân (Portability)",
    completed: true,
  }).catch(() => undefined);

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    legalBasis: "Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 & Nghị định 356/2025/NĐ-CP",
    profile: user,
    addresses,
    kycSummary: kyc,
    savedAccounts: savedAccounts.map((acc) => ({
      id: acc.id,
      label: acc.label,
      bankName: acc.bankName,
      accountNumberLast4: acc.accountNumber.slice(-4),
      accountHolder: acc.accountHolder,
      kind: acc.kind,
    })),
    pledges,
    consents,
    dsrRequests,
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="tutefund-personal-data-${userId.slice(0, 8)}.json"`,
      ...NO_STORE,
    },
  });
}
