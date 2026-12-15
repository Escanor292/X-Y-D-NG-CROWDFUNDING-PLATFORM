import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || (session.user as any).role !== "ADMIN") {
      return NextResponse.json({ error: "Access denied. Admin role required." }, { status: 403 });
    }
    if (!(await userHasPermission(session?.user as any, "admin.users"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { userId } = await context.params;
    const body = await req.json();
    const { status } = body;

    const validStatuses = ["NORMAL", "PRO", "BANNED"];
    if (!status || !validStatuses.includes(status)) {
      return NextResponse.json(
        { error: "Invalid status. Only NORMAL, PRO, or BANNED are accepted." },
        { status: 400 }
      );
    }

    const updatedUser = await prisma.users.update({
      where: { id: userId },
      data: { status },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
      },
    });

    return NextResponse.json({
      message: `Status updated`,
      users: updatedUser,
      user: updatedUser,
    });
  } catch (error: any) {
    console.error("[POST /api/admin/users/:userId/update-status]", error);
    return NextResponse.json(
      { error: error.message || "Error updating user status" },
      { status: 500 }
    );
  }
}
