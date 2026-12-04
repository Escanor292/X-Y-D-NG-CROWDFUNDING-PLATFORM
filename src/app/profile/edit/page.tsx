import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function ProfileEditRedirect() {
  const session = await auth();

  if (!session?.user) {
    redirect("/auth/login");
  }

  // Load the user from the database to get the id
  const dbUser = await prisma.users.findUnique({
    where: { email: session.user.email! },
    select: { id: true }
  });

  if (!dbUser) {
    redirect("/auth/login");
  }

  // Redirect to that user's edit page
  redirect(`/profile/${dbUser.id}/edit`);
}
