import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { creatorPledgesWhere } from "@/lib/creator-pledges";
import { redirect } from "next/navigation";
import CreatorOrdersClient from "./CreatorOrdersClient";

export const dynamic = "force-dynamic";

export default async function CreatorOrdersPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/login?callbackUrl=/dashboard/creator/orders");

  const user = session.user as { id?: string; role?: string };
  if (!user.id) redirect("/auth/login");
  if (user.role === "BACKER") redirect("/upgrade");

  const pledges = await prisma.pledges.findMany({
    where: {
      status: { in: ["SUCCESS", "PENDING", "REFUNDED"] },
      ...creatorPledgesWhere(user.id),
    },
    orderBy: { createdAt: "desc" },
    take: 300,
    select: {
      id: true,
      status: true,
      fulfillmentType: true,
      fulfillmentStatus: true,
      quantity: true,
      amount: true,
      createdAt: true,
      displayName: true,
      phoneNumber: true,
      shippingAddress: true,
      shippingProvider: true,
      trackingNumber: true,
      isCashOnDelivery: true,
      campaigns: { select: { title: true } },
      rewards: {
        select: {
          title: true,
          campaigns: { select: { title: true } },
          projects: { select: { title: true } },
        },
      },
    },
  });

  const orders = pledges.map((pledge) => ({
    id: pledge.id,
    status: pledge.status,
    campaignTitle:
      pledge.campaigns?.title || pledge.rewards?.campaigns?.title || pledge.rewards?.projects?.title || "Shop order",
    rewardTitle: pledge.rewards?.title || "Free contribution",
    quantity: pledge.quantity,
    amount: Number(pledge.amount) || 0,
    createdAt: pledge.createdAt.toISOString(),
    recipientName: pledge.displayName || "Supporter",
    phone: pledge.phoneNumber || "—",
    address: pledge.shippingAddress || "No delivery needed",
    carrier: pledge.shippingProvider,
    trackingNumber: pledge.trackingNumber,
    isCod: pledge.isCashOnDelivery,
    fulfillmentType: pledge.fulfillmentType,
    fulfillmentStatus: pledge.fulfillmentStatus,
    canShip:
      pledge.status === "SUCCESS" &&
      pledge.fulfillmentType === "PHYSICAL" &&
      pledge.fulfillmentStatus === "PROCESSING",
  }));

  return <CreatorOrdersClient orders={orders} />;
}
