import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { formatVND, formatDate } from "@/lib/utils";
import CampaignGrowthProgress from "@/components/campaign/CampaignGrowthProgress";
import { auth } from "@/lib/auth";
import { Zap, Clock, ShieldCheck, Tag, Layers } from "lucide-react";
import ImageCarousel from "@/components/campaign/ImageCarousel";
import CampaignMediaView from "@/components/campaign/CampaignMediaView";
import CreatorLink from "@/components/campaign/CreatorLink";
import CampaignTabsWrapper from "@/components/campaign/CampaignTabsWrapper";
import CampaignHeader from "@/components/campaign/CampaignHeader";
import CampaignActions from "@/components/campaign/CampaignActions";
import FavoriteCount from "@/components/campaign/FavoriteCount";
import CampaignPageClient from "./CampaignPageClient";
import { CampaignProvider } from "@/contexts/CampaignContext";
import { asStringList } from "@/lib/campaign-helpers";
import { getTagLabel } from "@/lib/taxonomy-helpers";
import { categoryLabel } from "@/types/taxonomy";
import T from "@/i18n/T";
import CatalogLabel from "@/i18n/CatalogLabel";
import {
   getCategoryFilterUrl,
   getCampaignTypeFilterUrl,
   getFundingModelFilterUrl,
   getTagFilterUrl,
} from "@/lib/url-helpers";
import OwnerEditPanel from "@/components/OwnerEditPanel";
import { OwnerPageFrame } from "@/components/owner/OwnerPageFrame";
import { OwnerOnly } from "@/components/owner/OwnerViewContext";
import { isPublicCampaignStatus, campaignModerationLabel } from "@/lib/moderation/policy";
import { getCampaignReviewFields } from "@/lib/moderation/campaign-review";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, buildSocialMetadata, pickImageUrl, toPlainDescription } from "@/lib/seo";
import { getBrandConfig } from "@/lib/brand-config";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
   const { slug } = await params;
   const campaign = await prisma.campaigns.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
      select: {
         title: true,
         slug: true,
         description: true,
         imageUrl: true,
         images: true,
         status: true,
         updatedAt: true,
         currentAmount: true,
         goalAmount: true,
         users: { select: { name: true } },
      },
   });
   if (!campaign || !isPublicCampaignStatus(campaign.status)) {
      return { title: "Campaign", robots: { index: false, follow: false } };
   }

   const progressPercent = Math.round((Number(campaign.currentAmount) / Number(campaign.goalAmount)) * 100);
   const { brandName } = await getBrandConfig();

   return buildSocialMetadata({
      title: `${campaign.title} | ${brandName}`,
      description: toPlainDescription(campaign.description),
      path: `/campaigns/${campaign.slug}`,
      image: campaign.imageUrl || campaign.images?.[0],
      type: "article",
      modifiedTime: campaign.updatedAt.toISOString(),
      authors: campaign.users?.name ? [campaign.users.name] : undefined,
      brandName,
   });
}

export default async function CampaignDetailPage({ params }: Params) {
   const { slug } = await params;
   const [session, { brandName }] = await Promise.all([auth(), getBrandConfig()]);

   const campaign = await prisma.campaigns.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
      include: {
         users: { select: { id: true, name: true, avatar: true, status: true } },
         projects: { select: { id: true, title: true, slug: true } },
         rewards: { orderBy: { minAmount: "asc" } },
         pledges: {
            where: { status: "SUCCESS" },
            orderBy: { createdAt: "desc" },
            take: 5,
            include: { users: { select: { id: true, name: true, avatar: true } } }
         },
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
                     viewCount: true,
                     likeCount: true,
                     commentCount: true,
                     users: {
                        select: {
                           id: true,
                           name: true,
                           avatar: true,
                        },
                     },
                  },
               },
            },
            orderBy: { order: "asc" },
         },
         _count: {
            select: {
               pledges: { where: { status: "SUCCESS" } },
               campaign_followers: true
            },
         },
      },
   });

   if (!campaign) {
      return notFound();
   }

   const isCreator = session?.user && (session.user as any).id === campaign.creatorId;
   const isAdmin = session?.user && ((session.user as any).role === "ADMIN" || (session.user as any).isAdmin === true);
   if (!isPublicCampaignStatus(campaign.status) && !isCreator && !isAdmin) {
      return notFound();
   }

   const review = (!isPublicCampaignStatus(campaign.status) && (isCreator || isAdmin))
      ? (await getCampaignReviewFields([campaign.id]))[campaign.id]
      : null;
   const percentRaised = Math.round((Number(campaign.currentAmount) / Number(campaign.goalAmount)) * 100);
   const daysLeft = campaign.endDate ? Math.max(0, Math.ceil((new Date(campaign.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : "No deadline";

   const storedImages = asStringList(campaign.images);
   const campaignImages = storedImages.length > 0
      ? storedImages
      : campaign.imageUrl
         ? [campaign.imageUrl]
         : [];
   const campaignTags = asStringList(campaign.tags);

   const serializedCampaign = {
      ...campaign,
      goalAmount: Number(campaign.goalAmount),
      currentAmount: Number(campaign.currentAmount),
      feeRate: Number(campaign.feeRate),
      createdAt: campaign.createdAt.toISOString(),
      updatedAt: campaign.updatedAt.toISOString(),
      startDate: campaign.startDate?.toISOString() || null,
      endDate: campaign.endDate?.toISOString() || null,
      rewards: campaign.rewards?.map(reward => ({
         ...reward,
         minAmount: Number(reward.minAmount),
         deliveryDate: reward.deliveryDate?.toISOString() || null,
         createdAt: reward.createdAt.toISOString(),
         updatedAt: reward.updatedAt.toISOString(),
      })),
      pledges: campaign.pledges?.map(pledge => ({
         ...pledge,
         amount: Number(pledge.amount),
         tipAmount: Number(pledge.tipAmount),
         platformFee: Number(pledge.platformFee),
         vatAmount: Number(pledge.vatAmount),
         totalAmount: Number(pledge.totalAmount),
         createdAt: pledge.createdAt.toISOString(),
         updatedAt: pledge.updatedAt.toISOString(),
         refundedAt: pledge.refundedAt?.toISOString() || null,
      })),
      linkedBlogs: campaign.campaign_blog_links?.map(link => ({
         ...link,
         createdAt: link.createdAt.toISOString(),
         blogPost: {
            ...link.blog_posts,
            publishedAt: link.blog_posts.publishedAt?.toISOString() || null,
         },
      })) || [],
   };

   return (
      <CampaignProvider>
         <OwnerPageFrame isOwner={!!isCreator} kind="campaign" id={campaign.id}>
            <div className="min-h-screen bg-gray-50">
               {isPublicCampaignStatus(campaign.status) && (
                  <JsonLd
                     data={{
                        "@context": "https://schema.org",
                        "@type": "FundraiserCampaign",
                        "name": campaign.title,
                        "description": toPlainDescription(campaign.description),
                        "url": absoluteUrl(`/campaigns/${campaign.slug}`),
                        "image": pickImageUrl(campaign.imageUrl, campaign.images?.[0]),
                        "organizer": {
                           "@type": "Person",
                           "name": campaign.users?.name || "Anonymous",
                        },
                        "fundingGoal": {
                           "@type": "MonetaryAmount",
                           "currency": "VND",
                           "value": Number(campaign.goalAmount),
                        },
                        "moneyRaised": {
                           "@type": "MonetaryAmount",
                           "currency": "VND",
                           "value": Number(campaign.currentAmount),
                        },
                        "numberOfParticipants": campaign._count?.pledges || 0,
                        "startDate": campaign.startDate?.toISOString(),
                        "endDate": campaign.endDate?.toISOString(),
                        "isPartOf": {
                           "@type": "WebSite",
                           "name": brandName,
                           "url": absoluteUrl("/"),
                        },
                     }}
                  />
               )}
               <div className="border-b border-gray-200 bg-white">
                  <div className="max-w-7xl mx-auto px-6 py-4">
                     <div className="flex items-center gap-2 text-sm">
                        <span className="text-gray-500">Campaign</span>
                        <span className="text-gray-300">•</span>
                        <span className="text-gray-900 font-semibold">{categoryLabel(campaign.category)}</span>
                     </div>
                  </div>
               </div>

               <div className="max-w-7xl mx-auto px-6 py-8">
                  {!isPublicCampaignStatus(campaign.status) && (
                     <div className={`mb-6 rounded-2xl border px-5 py-4 text-sm ${campaign.status === "PENDING_REVIEW"
                        ? "border-amber-200 bg-amber-50 text-amber-800"
                        : campaign.status === "CANCELED"
                           ? "border-red-200 bg-red-50 text-red-700"
                           : "border-gray-200 bg-gray-50 text-gray-700"
                        }`}>
                        This is a preview. The campaign status is {campaignModerationLabel(campaign.status, review?.moderationAction)}.
                        {review?.rejectionReason ? ` Reason: ${review.rejectionReason}` : ""}
                        {isCreator ? " The public cannot see this campaign yet." : ""}
                     </div>
                  )}
                  <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm p-8">
                     <CampaignHeader
                        title={campaign.title}
                        description={campaign.description}
                        campaignCode={campaign.campaignCode}
                        project={campaign.projects}
                     />

                     <div className="mt-8">
                        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10">
                           <div>
                              <div className="mb-6">
                                 <CampaignMediaView
                                    images={campaignImages}
                                    alt={campaign.title}
                                    videoUrl={campaign.videoUrl}
                                    campaignId={campaign.id}
                                    campaignTitle={campaign.title}
                                    rewards={campaign.rewards?.map((r) => ({
                                       id: r.id,
                                       title: r.title,
                                       minAmount: Number(r.minAmount),
                                       description: r.description,
                                       currentStock: r.maxQuantity,
                                    }))}
                                 />
                              </div>

                              <div className="py-6 border-t border-gray-100 space-y-5">
                                 <div className="space-y-3">
                                    <div className="flex flex-wrap items-center gap-2">
                                       <Link
                                          href={getCategoryFilterUrl(campaign.category)}
                                          aria-label={`Filter campaigns by category: ${categoryLabel(campaign.category)}`}
                                          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-1 bg-sky-50 text-sky-800 rounded-full text-[0.625rem] font-black uppercase tracking-wide border border-sky-200 shadow-sm hover:bg-sky-100 transition-all cursor-pointer"
                                       >
                                          <Tag size={12} />
                                          {categoryLabel(campaign.category)}
                                       </Link>
                                       <Link
                                          href={getCampaignTypeFilterUrl(campaign.type)}
                                          aria-label={`Filter campaigns by type: ${campaign.type}`}
                                          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-1 rounded-full text-[0.625rem] font-black uppercase tracking-widest border shadow-sm transition-all cursor-pointer ${campaign.type === 'REWARD'
                                          ? 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
                                          : 'bg-orange-50 text-orange-600 border-orange-100 hover:bg-orange-100'
                                          }`}
                                       >
                                          <Layers size={12} />
                                          <CatalogLabel kind="type" value={campaign.type} />
                                       </Link>
                                       <Link
                                          href={getFundingModelFilterUrl(campaign.fundingModel)}
                                          aria-label={`Filter campaigns by funding model: ${campaign.fundingModel}`}
                                          className="inline-flex shrink-0 items-center whitespace-nowrap px-3 py-1 rounded-full text-[0.625rem] font-black uppercase tracking-widest border shadow-sm bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100 transition-all cursor-pointer"
                                       >
                                          <CatalogLabel kind="funding" value={campaign.fundingModel} />
                                       </Link>
                                       {campaign.isFeatured && (
                                          <Link
                                             href="/projects?isFeatured=true"
                                             aria-label="Filter featured campaigns"
                                             className="inline-flex shrink-0 items-center whitespace-nowrap px-3 py-1 rounded-full text-[0.625rem] font-black uppercase tracking-wide border shadow-sm bg-amber-600 text-white border-amber-700 hover:bg-amber-700 transition-all cursor-pointer"
                                          >
                                             <T k="catalog.featured" />
                                          </Link>
                                       )}
                                    </div>

                                    {campaignTags.length > 0 && !campaignTags.some((tag) => tag.toLowerCase() === "fixture") && !String(campaign.title || "").includes("[FIXTURE") && (
                                       <div className="flex flex-wrap gap-2">
                                          {campaignTags.map((tag: string, index: number) => (
                                             <Link
                                                key={index}
                                                href={getTagFilterUrl(tag)}
                                                aria-label={`Filter campaigns by tag: ${getTagLabel(tag)}`}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-50 text-gray-500 rounded-md border border-gray-100 text-[0.6875rem] font-semibold hover:bg-gray-100 hover:text-gray-900 hover:scale-105 transition-all cursor-pointer"
                                             >
                                                <span className="text-gray-400 font-bold">#</span>
                                                {getTagLabel(tag)}
                                             </Link>
                                          ))}
                                       </div>
                                    )}
                                 </div>

                                 <div className="flex items-center gap-4 pt-1">
                                    <div className="flex items-center gap-2">
                                                                               <span className="text-xs text-gray-500 font-semibold">Bởi</span>
                                       <CreatorLink
                                          creatorId={campaign.users?.id || ""}
                                          creatorName={campaign.users?.name || "Anonymous"}
                                          creatorAvatar={campaign.users?.avatar}
                                       />
                                    </div>

                                    {campaign.users?.status === "PRO" && (
                                       <div className="flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-100">
                                          <Zap size={12} className="fill-emerald-500 text-emerald-500" />
                                          <span className="text-[0.625rem] font-black uppercase tracking-wider">Pro Creator</span>
                                       </div>
                                    )}
                                 </div>
                              </div>
                           </div>

                           <div>
                              <div className="lg:sticky lg:top-24 space-y-6">
                                 <CampaignGrowthProgress
                                    currentAmount={Number(campaign.currentAmount)}
                                    goalAmount={Number(campaign.goalAmount)}
                                    showTree={true}
                                    showAnimatedHead={true}
                                    size="lg"
                                    variant="default"
                                 />

                                 <div className="grid grid-cols-2 gap-4">
                                    <div className="flex items-center gap-3 text-gray-600">
                                       <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                       </svg>
                                       <div>
                                          <div className="text-2xl font-bold text-gray-900">{campaign._count.pledges.toLocaleString()}</div>
                                          <div className="text-sm text-gray-500"><T k="campaign.backersLabel" /></div>
                                       </div>
                                    </div>

                                    <FavoriteCount
                                       campaignId={campaign.id}
                                       campaignSlug={campaign.slug}
                                    />

                                    <div className="flex items-center gap-3 text-gray-600 col-span-2">
                                       <Clock className="w-5 h-5 text-gray-400" />
                                       <div>
                                          <div className="text-2xl font-bold text-gray-900">
                                             {typeof daysLeft === "number" ? daysLeft : <T k="campaign.noDeadline" />}
                                          </div>
                                          <div className="text-sm text-gray-500">
                                             {typeof daysLeft === "number" ? <T k="campaign.daysLeftLabel" /> : null}
                                          </div>
                                       </div>
                                    </div>
                                 </div>

                                 <CampaignPageClient
                                    campaignId={campaign.id}
                                    campaignSlug={slug}
                                    campaignTitle={campaign.title}
                                    rewards={(serializedCampaign.rewards || []) as any}
                                    creatorId={campaign.creatorId}
                                    creatorName={campaign.users.name}
                                    campaignStatus={campaign.status}
                                 />

                                 {campaign.endDate && (
                                    <div className="text-xs text-gray-500 pt-4 border-t border-gray-200 leading-relaxed">
                                       <span className="font-semibold"><CatalogLabel kind="funding" value={campaign.fundingModel} />:</span>{" "}
                                       <T k={campaign.fundingModel === "KEEP_IT_ALL" ? "campaign.kiaDesc" : "campaign.aonDesc"} />
                                    </div>
                                 )}

                                 <CampaignActions
                                    campaignTitle={campaign.title}
                                    campaignSlug={slug}
                                    campaignId={campaign.id}
                                 />
                              </div>
                           </div>
                        </div>
                     </div>

                     <div className="border-t border-gray-100 pt-6">
                        <CampaignTabsWrapper
                           campaign={serializedCampaign}
                           isCreator={!!isCreator}
                           slug={slug}
                           daysLeft={daysLeft}
                           percentRaised={percentRaised}
                        />
                     </div>
                  </div>
               </div>

               <OwnerOnly>
                  <OwnerEditPanel
                     isOwner={!!isCreator}
                     besideEye
                     blocks={[
                        {
                           label: 'Campaign info',
                           editUrl: `/dashboard/creator/edit/${slug}`,
                           description: 'Title, description, image, tags'
                        },
                        {
                           label: 'Rewards',
                           editUrl: `/dashboard/creator/rewards/${slug}`,
                           description: 'Manage gifts'
                        }
                     ]}
                  />
               </OwnerOnly>
            </div>
         </OwnerPageFrame>
      </CampaignProvider>
   );
}
