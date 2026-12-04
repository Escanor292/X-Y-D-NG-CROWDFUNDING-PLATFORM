import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/auth/login");
  }

  const sessionUser = session.user as { id?: string; email?: string | null };

  let dbUser: { id: string } | null = null;
  if (sessionUser.id) {
    dbUser = await prisma.users.findUnique({
      where: { id: sessionUser.id },
      select: { id: true },
    });
  }
  if (!dbUser && sessionUser.email) {
    dbUser = await prisma.users.findUnique({
      where: { email: sessionUser.email },
      select: { id: true },
    });
  }

  // Do not send the user back to /auth/login when a session exists: middleware would bounce them to /dashboard.
  if (!dbUser) {
    redirect("/");
  }

  redirect(`/profile/${dbUser.id}`);
}
