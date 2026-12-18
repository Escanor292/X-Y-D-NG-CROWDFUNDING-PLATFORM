import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import OwnerEditPanel from "@/components/OwnerEditPanel";
import Link from "next/link";
import { Rocket, ArrowRight } from "lucide-react";
import HeroSection from "@/components/shared/HeroSection";
import StatsSection from "@/components/shared/StatsSection";
import WhyUsSection from "@/components/shared/WhyUsSection";
import ThreeStepsSection from "@/components/shared/ThreeStepsSection";
import TestimonialsSection from "@/components/shared/TestimonialsSection";
import CTASection from "@/components/shared/CTASection";
import { CampaignGrid } from "@/components/campaigns/CampaignGrid";
import { toCampaignListItem, campaignCardSelect } from "@/lib/campaign-helpers";
import { getBrandConfig, getCampaignHeroSlides } from "@/lib/brand-config";
import { mergeHeroSlides } from "@/lib/brand-shared";
import { getPlatformStats, type PlatformStats } from "@/lib/platform-stats";
import T from "@/i18n/T";

import { buildSocialMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const { brandName } = await getBrandConfig();
  return buildSocialMetadata({
    title: `${brandName} - Community fundraising in Vietnam`,
    description:
      "Open a campaign, take bank transfers through the platform escrow account, and withdraw after delivery. Fees, refund windows and payout rules are written down on the policy pages.",
    path: "/",
    brandName,
  });
}

export default async function Home() {
  let session: any = null;
  try {
    session = await auth();
  } catch (error) {
    console.error("[HOME] auth failed", error);
  }

  let currentUser: { id: string } | null = null;
  let featured: ReturnType<typeof toCampaignListItem>[] = [];
  let stats: PlatformStats | null = null;
  const brandPromise = getBrandConfig();
  const statsPromise = getPlatformStats().catch((error) => {
    console.error("[HOME] stats unavailable", error);
    return null;
  });
  try {
    if (session?.user?.email) {
      currentUser = await prisma.users.findUnique({
        where: { email: session.user.email },
        select: { id: true },
      });
    }
    const campaigns = await prisma.campaigns.findMany({
      where: { status: "ACTIVE" },
      select: {
        ...campaignCardSelect,
        users: { select: { id: true, name: true, displayName: true, avatar: true, status: true } },
        _count: {
          select: {
            pledges: { where: { status: "SUCCESS" } },
            campaign_followers: true,
          },
        },
      },
      take: 6,
      orderBy: { createdAt: "desc" },
    });
    featured = campaigns.map(toCampaignListItem);
  } catch (error) {
    console.error("[HOME] database unavailable", error);
  }
  const [brand, loadedStats] = await Promise.all([brandPromise, statsPromise]);
  stats = loadedStats;
  const campaignHero = brand.heroMode !== "current" && brand.useCampaignImages
    ? await getCampaignHeroSlides(brand.campaignLimit)
    : [];
  const heroSlides = mergeHeroSlides(
    brand.heroImages.map((image) => ({ url: image.url, title: image.title })),
    campaignHero,
  );

  return (
    <main className="min-h-screen bg-background">
      <div className="text-center text-4xl py-2">😊 Deploy test - smiley face marker</div>
      <HeroSection
        visual={{
          mode: brand.heroMode,
          heroMark: brand.heroMark,
          intervalSec: brand.heroIntervalSec,
          slides: heroSlides,
        }}
      />
      <StatsSection initial={stats} />
      <WhyUsSection />

      <section className="page-gutter-x py-16 sm:py-20">
        <div className="mx-auto max-w-page">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-12">
            <div>
              <h2 className="mb-2 font-display text-3xl font-bold text-dblue sm:text-4xl">
                <T k="home.featured" />
              </h2>
              <p className="text-gray-500"><T k="home.featuredSub" /></p>
            </div>
            <Link
              href="/campaigns"
              className="flex shrink-0 items-center gap-2 text-sm font-bold text-pgreen hover:underline group"
            >
              <T k="home.seeAll" />
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
            </Link>
          </div>

          {featured.length > 0 ? (
            <CampaignGrid projects={featured} railOnMobile />
          ) : (
            <div className="glass rounded-3xl py-16 text-center sm:py-24">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Rocket className="text-gray-300" size={32} />
              </div>
              <h3 className="text-xl font-black text-gray-900 mb-2"><T k="home.emptyTitle" /></h3>
              <p className="text-gray-400 text-sm font-medium">
                <T k="home.emptySub" />
              </p>
            </div>
          )}
        </div>
      </section>

      <ThreeStepsSection />
      <TestimonialsSection />
      <CTASection />

      {currentUser && (
        <OwnerEditPanel
          isOwner={true}
          blocks={[
            {
              label: "Customize profile",
              editUrl: `/profile/${currentUser.id}/customize`,
              description: "Presets, colors, sections, drag-and-drop, and preview",
            },
            {
              label: "Edit profile",
              editUrl: `/profile/${currentUser.id}/edit`,
              description: "Profile photo, bio, links, and privacy",
            },
          ]}
        />
      )}
    </main>
  );
}
