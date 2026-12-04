import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { userHasPermission } from "@/lib/permissions";
import { listRefundQueue } from "@/lib/payment/refund-queue";
import RefundQueueClient from "./RefundQueueClient";

export const dynamic = "force-dynamic";

export default async function AdminRefundsPage() {
  const session = await auth();
  const user = session?.user as { role?: string; isAdmin?: boolean } | undefined;
  if (!session?.user || (user?.role !== "ADMIN" && !user?.isAdmin)) redirect("/");
  if (!(await userHasPermission(session.user, "admin.finance"))) redirect("/dashboard/admin");

  const data = await listRefundQueue();
  return <RefundQueueClient initialData={data} />;
}
