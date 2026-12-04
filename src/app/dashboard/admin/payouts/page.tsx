import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { userHasPermission } from "@/lib/permissions";
import { listPayoutsForAdmin } from "@/lib/payout/payout-service";
import PayoutQueueClient from "./PayoutQueueClient";

export const dynamic = "force-dynamic";

export default async function AdminPayoutsPage() {
  const session = await auth();
  const user = session?.user as { role?: string; isAdmin?: boolean } | undefined;
  if (!session?.user || (user?.role !== "ADMIN" && !user?.isAdmin)) redirect("/");
  if (!(await userHasPermission(session.user, "admin.finance"))) redirect("/dashboard/admin");

  const payouts = await listPayoutsForAdmin("ALL");
  return <PayoutQueueClient initialPayouts={payouts} />;
}
