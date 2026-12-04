import { prisma } from "@/lib/prisma";
export type KYCStatus = "PENDING" | "VERIFIED" | "REJECTED" | string;

/**
 * Whether the user has completed KYC
 */
export async function isKYCVerified(userId: string): Promise<boolean> {
  const kyc = await prisma.kyc_info.findUnique({
    where: { userId },
  });

  return kyc?.verificationStatus === "VERIFIED";
}

/**
 * Load the user's KYC record
 */
export async function getKYCInfo(userId: string) {
  return await prisma.kyc_info.findUnique({
    where: { userId },
  });
}

/**
 * Transaction limits for the user's KYC status
 */
export async function getTransactionLimit(userId: string) {
  const kyc = await getKYCInfo(userId);
  const kycStatus = kyc?.verificationStatus || "PENDING";

  // Look up a limit set specifically for this user
  let limit = await prisma.transaction_limits.findUnique({
    where: { userId },
  });

  // Otherwise use the default limit for this KYC status
  if (!limit) {
    limit = await prisma.transaction_limits.findFirst({
      where: {
        userId: null,
        kycStatus: kycStatus as KYCStatus,
        isActive: true,
      },
    });
  }

  // If there is still none, return the built-in default
  if (!limit) {
    return getDefaultLimit(kycStatus as KYCStatus);
  }

  return limit;
}

/**
 * Built-in limits by KYC status
 */
function getDefaultLimit(kycStatus: KYCStatus) {
  switch (kycStatus) {
    case "VERIFIED":
      return {
        maxPerTransaction: 500000000, // 500 million
        maxPerDay: 1000000000, // 1 billion
        maxPerMonth: 5000000000, // 5 billion
        maxTransactionsPerDay: 20,
      };
    case "PENDING":
    case "REJECTED":
    case "EXPIRED":
    default:
      return {
        maxPerTransaction: 20000000, // 20 million (Vietnamese law)
        maxPerDay: 50000000, // 50 million
        maxPerMonth: 200000000, // 200 million
        maxTransactionsPerDay: 5,
      };
  }
}

/**
 * Whether a transaction exceeds the limit
 */
export async function checkTransactionLimit(
  userId: string | null,
  amount: number
): Promise<{ allowed: boolean; reason?: string; limit?: any }> {
  // Guest user (not signed in)
  if (!userId) {
    const guestLimit = 20000000; // 20 million
    if (amount > guestLimit) {
      return {
        allowed: false,
        reason: `Giao dịch vượt hạn mức ${guestLimit.toLocaleString("vi-VN")} ₫ của khách vãng lai. Vui lòng đăng nhập và xác minh danh tính.`,
      };
    }
    return { allowed: true };
  }

  // Load the limit
  const limit = await getTransactionLimit(userId);

  // Check the per-transaction limit
  if (amount > Number(limit.maxPerTransaction)) {
    return {
      allowed: false,
      reason: `Giao dịch vượt hạn mức ${Number(limit.maxPerTransaction).toLocaleString("vi-VN")} ₫. Xác minh danh tính để nâng hạn mức.`,
      limit,
    };
  }

  // Check the daily total
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayPledges = await prisma.pledges.findMany({
    where: {
      userId,
      status: "SUCCESS",
      createdAt: {
        gte: today,
      },
    },
  });

  const todayTotal = todayPledges.reduce((sum, p) => sum + Number(p.totalAmount), 0);

  if (todayTotal + amount > Number(limit.maxPerDay)) {
    return {
      allowed: false,
      reason: `Today's total exceeds ${Number(limit.maxPerDay).toLocaleString("vi-VN")} ₫.`,
      limit,
    };
  }

  // Check how many transactions were made today
  if (todayPledges.length >= limit.maxTransactionsPerDay) {
    return {
      allowed: false,
      reason: `You have reached the limit of ${limit.maxTransactionsPerDay} transactions today.`,
      limit,
    };
  }

  return { allowed: true, limit };
}

/**
 * Validate a national ID or passport number
 */
export function validateIDCard(idCard: string, type: "CMND" | "CCCD" | "PASSPORT"): boolean {
  if (type === "CMND") {
    // Legacy ID: 9 or 12 digits
    return /^\d{9}$|^\d{12}$/.test(idCard);
  } else if (type === "CCCD") {
    // Citizen ID: 12 digits
    return /^\d{12}$/.test(idCard);
  } else if (type === "PASSPORT") {
    // Passport: 8-9 letters and digits
    return /^[A-Z0-9]{8,9}$/.test(idCard);
  }
  return false;
}
