import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  PASSWORD_RESET_TTL_MS,
  createPasswordResetToken,
  getPasswordResetUrl,
  sendPasswordResetEmail,
} from "@/lib/password-reset";
import { isSimulationMode } from "@/lib/platform-settings";
import { redisRateLimit } from "@/lib/redis";
import { getConfiguredBrandName } from "@/lib/brand-config";

const RATE_LIMIT = { limit: 5, windowSeconds: 900 };

const GENERIC_RESPONSE = {
  message: "Đã gửi email đặt lại mật khẩu. Hãy kiểm tra hộp thư để đặt lại mật khẩu. Liên kết có hiệu lực trong 30 phút.",
};

function normalizeEmail(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip")?.trim() ||
      "unknown";
    const limited = await redisRateLimit(
      `rate_limit:forgot-password:${ip}`,
      RATE_LIMIT.limit,
      RATE_LIMIT.windowSeconds
    );
    if (limited === "limited") {
      return NextResponse.json(
        { error: "Bạn đã yêu cầu đặt lại mật khẩu quá nhiều lần. Vui lòng thử lại sau 15 phút." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const email = normalizeEmail(body.email);

    if (!email || email.length > 254 || !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ error: "Vui lòng nhập email hợp lệ." }, { status: 400 });
    }

    const user = await prisma.users.findUnique({
      where: { email },
      select: { id: true, email: true, name: true, password: true },
    });

    if (!user || !user.password) {
      return NextResponse.json(GENERIC_RESPONSE, { status: 202 });
    }

    const { rawToken, tokenHash } = createPasswordResetToken();
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);

    await prisma.$transaction([
      prisma.password_reset_tokens.deleteMany({ where: { userId: user.id, usedAt: null } }),
      prisma.password_reset_tokens.create({
        data: { userId: user.id, tokenHash, expiresAt },
      }),
    ]);

    const resetUrl = getPasswordResetUrl(rawToken, request.nextUrl.origin);
    const simulation = await isSimulationMode();
    const isProduction = process.env.NODE_ENV === "production";

    // SEC-05: Never return resetUrl or debugResetUrl in production,
    // or when an administrator has not explicitly turned simulation mode on.
    if (!isProduction && simulation) {
      const brandName = await getConfiguredBrandName();
      return NextResponse.json({
        ...GENERIC_RESPONSE,
        simulation: true,
        simulatedMail: {
          to: user.email,
          from: brandName,
          subject: `Đặt lại mật khẩu ${brandName} của bạn`,
          resetUrl,
        },
      }, { status: 202 });
    }

    try {
      await sendPasswordResetEmail({
        email: user.email,
        recipientName: user.name,
        resetUrl,
      });
    } catch (error) {
      console.error("[FORGOT_PASSWORD] Email delivery failed", error instanceof Error ? error.message : "unknown error");
      return NextResponse.json(GENERIC_RESPONSE, { status: 202 });
    }

    return NextResponse.json(GENERIC_RESPONSE, { status: 202 });
  } catch (error) {
    console.error("[FORGOT_PASSWORD] Request failed", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json(GENERIC_RESPONSE, { status: 202 });
  }
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
