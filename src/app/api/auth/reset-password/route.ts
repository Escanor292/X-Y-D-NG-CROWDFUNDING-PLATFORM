import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { hashPasswordResetToken } from "@/lib/password-reset";

const MIN_PASSWORD_LENGTH = 8;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const token = typeof body.token === "string" ? body.token.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return NextResponse.json({ error: "This password reset link is invalid or has expired." }, { status: 400 });
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      return NextResponse.json({ error: `New password must be at least ${MIN_PASSWORD_LENGTH} characters.` }, { status: 400 });
    }
    if (password !== confirmPassword) {
      return NextResponse.json({ error: "Confirmation password does not match." }, { status: 400 });
    }

    const tokenHash = hashPasswordResetToken(token);
    const now = new Date();
    const resetToken = await prisma.password_reset_tokens.findFirst({
      where: { tokenHash, usedAt: null, expiresAt: { gt: now } },
      select: { id: true, userId: true },
    });

    if (!resetToken) {
      return NextResponse.json({ error: "This password reset link is invalid or has expired." }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await prisma.$transaction(async (tx) => {
      const claimed = await tx.password_reset_tokens.updateMany({
        where: { id: resetToken.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });

      if (claimed.count !== 1) return false;

      await tx.users.update({
        where: { id: resetToken.userId },
        data: { password: hashedPassword, updatedAt: now },
      });
      await tx.password_reset_tokens.deleteMany({
        where: { userId: resetToken.userId, id: { not: resetToken.id } },
      });
      return true;
    });

    if (!result) {
      return NextResponse.json({ error: "This password reset link is invalid or has expired." }, { status: 400 });
    }

    return NextResponse.json({ message: "Password reset. You can log in with your new password." });
  } catch (error) {
    console.error("[RESET_PASSWORD] Request failed", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Could not reset your password right now. Please try again." }, { status: 500 });
  }
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
