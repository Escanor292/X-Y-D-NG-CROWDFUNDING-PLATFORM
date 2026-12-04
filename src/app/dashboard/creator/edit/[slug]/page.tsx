import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import CampaignEditForm from "@/components/campaign/CampaignEditForm";
import { getCampaignReviewFields } from "@/lib/moderation/campaign-review";
import { asStringList } from "@/lib/campaign-helpers";

interface EditCampaignPageProps {
  params: Promise<{ slug: string }>;
}

export default async function EditCampaignPage({ params }: EditCampaignPageProps) {
  const { slug } = await params;
  const session = await auth();

  if (!session?.user) {
    redirect("/auth/login");
  }

  const currentUser = session.user as any;

  // Load the campaign by slug
  const campaign = await prisma.campaigns.findUnique({
    where: { slug },
    include: {
      rewards: true,
      campaign_blog_links: {
        include: {
          blog_posts: {
            select: {
              id: true,
              title: true,
              slug: true,
              excerpt: true,
              coverImage: true,
              publishedAt: true,
            },
          },
        },
        orderBy: { order: "asc" },
      },
      _count: { select: { pledges: { where: { status: "SUCCESS" } } } },
    },
  });

  if (!campaign) {
    notFound();
  }

  // Check ownership
  if (campaign.creatorId !== currentUser.id && currentUser.role !== "ADMIN") {
    redirect(`/campaigns/${campaign.slug}`);
  }

  const review = (await getCampaignReviewFields([campaign.id]))[campaign.id];

  // Convert Decimal to number for Client Component
  const campaignData = {
    ...campaign,
    goalAmount: Number(campaign.goalAmount),
    currentAmount: Number(campaign.currentAmount),
    feeRate: Number(campaign.feeRate),
    images: asStringList(campaign.images),
    tags: asStringList(campaign.tags),
    linkedBlogIds: campaign.campaign_blog_links?.map(link => link.blogPostId) || [], // Extract blog IDs
    rejectionReason: review?.rejectionReason || null,
    successPledgeCount: campaign._count.pledges,
    rewards: campaign.rewards.map(reward => ({
      ...reward,
      minAmount: Number(reward.minAmount),
    })),
  };

  console.log("[EditCampaignPage] Campaign data:", {
    imageUrl: campaignData.imageUrl,
    images: campaignData.images,
    tags: campaignData.tags
  });

  return (
    <div className="min-h-screen bg-slate-50/50 py-24 px-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-black text-gray-900 mb-2">Edit campaign</h1>
          <p className="text-gray-400">Update your campaign details</p>
        </div>

        <CampaignEditForm campaign={campaignData as any} />
      </div>
    </div>
  );
}
