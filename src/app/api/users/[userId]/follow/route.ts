import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { followUser, getUserFollowStats, unfollowUser } from "@/lib/user-follows";
import { permissionDenied, userHasPermission } from "@/lib/permissions";

type Params = { params: Promise<{ userId: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { userId } = await params;
  const session = await auth();
  const viewerId = (session?.user as { id?: string } | undefined)?.id;
  const stats = await getUserFollowStats(userId, viewerId);
  return NextResponse.json(stats);
}

export async function POST(_req: Request, { params }: Params) {
  const session = await auth();
  const followerId = (session?.user as { id?: string } | undefined)?.id;
  if (!followerId) {
    return NextResponse.json({ error: "Please log in to follow." }, { status: 401 });
  }
  if (!(await userHasPermission(session!.user, "follow.users"))) {
    return NextResponse.json(permissionDenied("This account cannot follow users."), { status: 403 });
  }
  const { userId } = await params;
  try {
    const stats = await followUser(followerId, userId);
    return NextResponse.json({ success: true, ...stats });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Could not follow." }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const session = await auth();
  const followerId = (session?.user as { id?: string } | undefined)?.id;
  if (!followerId) {
    return NextResponse.json({ error: "Please log in." }, { status: 401 });
  }
  const { userId } = await params;
  const stats = await unfollowUser(followerId, userId);
  return NextResponse.json({ success: true, ...stats });
}
