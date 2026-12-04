import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import CreatorChannelsClient from "./CreatorChannelsClient";

export const dynamic = "force-dynamic";

export default async function CreatorChannelsPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/login?callbackUrl=/dashboard/creator/channels");

  const userId = (session.user as any).id;
  const userRole = (session.user as any).role;
  const isAdmin = userRole === "ADMIN" || (session.user as any).isAdmin;

  if (userRole === "BACKER" && !isAdmin) {
    redirect("/upgrade");
  }

  // Load all of the creator's campaigns and products
  const campaigns = await prisma.campaigns.findMany({
    where: isAdmin ? {} : { creatorId: userId },
    include: {
      rewards: {
        where: { isActive: true },
        include: {
          _count: {
            select: { pledges: { where: { status: "SUCCESS" } } },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      displayName: true,
      avatar: true,
      bio: true,
      email: true,
      status: true,
    },
  });

  const serializedCampaigns = campaigns.map((c) => ({
    id: c.id,
    title: c.title,
    slug: c.slug,
    campaignCode: c.campaignCode,
    imageUrl: c.imageUrl,
    status: c.status,
    rewards: c.rewards.map((r) => ({
      id: r.id,
      title: r.title,
      price: Number(r.minAmount),
      originalPrice: r.maxAmount ? Number(r.maxAmount) : null,
      stock: r.stock,
      isPreorder: r.isPreorder,
      deliveryDate: r.deliveryDate?.toISOString() || null,
      soldCount: r._count.pledges,
    })),
  }));

  return (
    <CreatorChannelsClient
      user={user}
      campaigns={serializedCampaigns}
    />
  );
}
