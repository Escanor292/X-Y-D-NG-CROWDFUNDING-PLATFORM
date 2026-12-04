import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { userHasPermission } from "@/lib/permissions";

const ROLES = ["BACKER", "CREATOR", "CREATOR_PRO", "ADMIN"] as const;

function isAdmin(user: unknown) {
  const actor = user as { role?: string; isAdmin?: boolean } | undefined;
  return actor?.role === "ADMIN" || actor?.isAdmin === true;
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user || !isAdmin(session.user) || !(await userHasPermission(session.user, "admin.users"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const role = ROLES.includes(body.role) ? body.role : null;

  if (name.length < 2) return NextResponse.json({ error: "Enter a username." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Invalid email." }, { status: 400 });
  }
  if (password.length < 6) return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
  if (!role) return NextResponse.json({ error: "Choose a role." }, { status: 400 });

  const existing = await prisma.users.findUnique({ where: { email }, select: { id: true } });
  if (existing) return NextResponse.json({ error: "This email already has an account." }, { status: 409 });

  const hashed = await bcrypt.hash(password, 10);
  const user = await prisma.users.create({
    data: {
      id: crypto.randomUUID(),
      name,
      displayName: name,
      email,
      password: hashed,
      role: role === "CREATOR_PRO" ? "CREATOR" : role,
      status: role === "CREATOR_PRO" ? "PRO" : "NORMAL",
      isAdmin: role === "ADMIN",
      isOrganization: body.isOrganization === true,
      updatedAt: new Date(),
    },
    select: { id: true, name: true, email: true, role: true, status: true },
  });

  return NextResponse.json({ success: true, user }, { status: 201 });
}
