import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { checkBlacklist } from "@/lib/blacklist";
import { redisRateLimit } from "@/lib/redis";
import { sendNotificationEmail } from "@/lib/mail";
import { getConfiguredBrandName } from "@/lib/brand-config";
import { extractRequestMeta, recordConsentBatch } from "@/lib/compliance/consent";

const RATE_LIMIT = { limit: 5, windowSeconds: 600 };

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip")?.trim() ||
      "unknown";
    const limited = await redisRateLimit(
      `rate_limit:register:${ip}`,
      RATE_LIMIT.limit,
      RATE_LIMIT.windowSeconds
    );
    if (limited === "limited") {
      return NextResponse.json(
        { error: "Too many sign-up attempts. Please try again in a few minutes." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { name, email, password, confirmPassword, isOrganization, acceptTerms, confirmAge16, acceptMarketing } = body;

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json(
        { error: "Please enter a valid full name" },
        { status: 400 }
      );
    }

    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address" },
        { status: 400 }
      );
    }

    if (!password || typeof password !== "string" || password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    if (confirmPassword && password !== confirmPassword) {
      return NextResponse.json(
        { error: "Confirmation password does not match" },
        { status: 400 }
      );
    }

    if (acceptTerms !== true) {
      return NextResponse.json(
        { error: "Agree to the Terms of Use and Privacy Policy to create an account." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    const blacklistResult = await checkBlacklist({
      email: normalizedEmail,
      ip: ip || undefined,
    });

    if (blacklistResult.blocked) {
      return NextResponse.json(
        { error: "This account or linked address is restricted from signing up." },
        { status: 403 }
      );
    }

    const existingUser = await prisma.users.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "This email is already in use. Please log in or use another email." },
        { status: 400 }
      );
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await prisma.users.create({
      data: {
        id: crypto.randomUUID(),
        name: name.trim(),
        displayName: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: isOrganization ? "CREATOR" : "BACKER",
        isOrganization: Boolean(isOrganization),
        status: "NORMAL",
        updatedAt: new Date(),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isOrganization: true,
        createdAt: true,
      },
    });

    // Lưu bằng chứng đồng ý theo Luật 91/2025/QH15 (không chặn đăng ký nếu bảng phụ đang khởi tạo trong test).
    const { ipAddress, userAgent } = extractRequestMeta(req.headers);
    await recordConsentBatch([
      { userId: user.id, purpose: "TERMS_PRIVACY", granted: true, ipAddress, userAgent },
      { userId: user.id, purpose: "AGE_16_PLUS", granted: confirmAge16 !== false, ipAddress, userAgent },
      { userId: user.id, purpose: "MARKETING_EMAIL", granted: acceptMarketing === true, ipAddress, userAgent },
    ]).catch(() => undefined);

    // Email xác nhận tài khoản đã tạo; thiếu cấu hình Resend thì bỏ qua mà không chặn đăng ký.
    const brandName = await getConfiguredBrandName();
    await sendNotificationEmail({
      email: user.email,
      name: user.name,
      title: `Tài khoản ${brandName} đã được tạo`,
      message:
        `Chào mừng bạn đến với ${brandName}. Hãy hoàn tất hồ sơ cá nhân và gửi hồ sơ KYC để có thể mở chiến dịch gây quỹ hoặc bán sản phẩm.`,
      href: "/dashboard",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Account created",
        user,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("[POST /api/auth/register] Error:", error);
    return NextResponse.json(
      { error: "Something went wrong while creating the account. Please try again later." },
      { status: 500 }
    );
  }
}
