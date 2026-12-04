import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getCreatorPayoutOverview } from "@/lib/payout/payout-service";
import PayoutClient from "./PayoutClient";

export const dynamic = "force-dynamic";

export default async function CreatorPayoutPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/login?callbackUrl=/dashboard/creator/payout");

  const user = session.user as { id?: string; role?: string };
  if (!user.id) redirect("/auth/login");
  if (user.role === "BACKER") redirect("/upgrade");

  const { balance, requests, kycName } = await getCreatorPayoutOverview(user.id);
  return <PayoutClient balance={balance} requests={requests} kycName={kycName} />;
}
