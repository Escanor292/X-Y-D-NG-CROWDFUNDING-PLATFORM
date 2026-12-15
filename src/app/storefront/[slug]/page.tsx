import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { buildSocialMetadata } from "@/lib/seo";
import { getBrandConfig } from "@/lib/brand-config";
import {
  ShieldCheck,
  Package,
  RotateCcw,
  Star,
  CheckCircle2,
  Building2,
  Sparkles,
  ShoppingBag,
  ExternalLink,
  MessageCircle,
} from "lucide-react";
import { formatVND } from "@/lib/utils";
import ProductsMarketplaceClient, { MarketplaceProduct } from "@/components/products/ProductsMarketplaceClient";
import { asStringList } from "@/lib/campaign-helpers";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  // Look up by campaign or user
  const [campaign, { brandName: platformBrandName }] = await Promise.all([
    prisma.campaigns.findFirst({
      where: {
        OR: [{ id: slug }, { title: { contains: slug } }],
      },
      include: { users: true },
    }),
    getBrandConfig(),
  ]);

  const title = campaign ? `${campaign.title} — Official Store` : "Creative Store";
  return buildSocialMetadata({
    title,
    description: campaign?.description || `The store for genuine creative products on ${platformBrandName}.`,
    path: `/storefront/${slug}`,
    brandName: platformBrandName,
  });
}

export default async function StorefrontPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { brandName: platformBrandName } = await getBrandConfig();

  // Find the matching campaign or creator
  const campaign = await prisma.campaigns.findFirst({
    where: {
      OR: [{ id: slug }, { title: { contains: slug } }],
    },
    include: {
      users: true,
      rewards: {
        where: { isActive: true },
        include: {
          product_reviews: { select: { rating: true } },
          _count: { select: { pledges: { where: { status: "SUCCESS" } } } },
        },
      },
    },
  });

  // If no campaign matches, try the user
  const user = !campaign
    ? await prisma.users.findFirst({
        where: {
          OR: [{ id: slug }, { name: { contains: slug } }],
        },
        include: {
          campaigns: {
            include: {
              rewards: {
                where: { isActive: true },
                include: {
                  product_reviews: { select: { rating: true } },
                  _count: { select: { pledges: { where: { status: "SUCCESS" } } } },
                },
              },
            },
          },
        },
      })
    : null;

  if (!campaign && !user) {
    notFound();
  }

  const brandName = campaign ? campaign.title : (user?.displayName || user?.name || "Store");
  const creator = campaign ? campaign.users : user;
  const rows = campaign
    ? campaign.rewards.map((reward) => ({ reward, camp: campaign, creator }))
    : (user?.campaigns || []).flatMap((item) => item.rewards.map((reward) => ({ reward, camp: item, creator: user })));

  const products: MarketplaceProduct[] = rows.map(({ reward: r, camp, creator: shop }) => {
    const reviews = r.product_reviews || [];
    const avgRating =
      reviews.length > 0
        ? reviews.reduce((sum, item) => sum + (item.rating || 5), 0) / reviews.length
        : 5;

    return {
      id: r.id,
      title: r.title,
      description: r.description,
      price: Number(r.minAmount) || 0,
      originalPrice: r.maxAmount ? Number(r.maxAmount) : null,
      stock: r.stock,
      images: asStringList(r.productImages),
      isPreorder: r.isPreorder,
      deliveryDate: r.deliveryDate ? r.deliveryDate.toISOString() : null,
      averageRating: avgRating,
      reviewCount: reviews.length,
      soldCount: r._count?.pledges || 0,
      category: camp?.category || null,
      tags: asStringList(camp?.tags),
      location: shop?.location || null,
      campaign: camp
        ? {
            id: camp.id,
            title: camp.title,
            creatorName: shop?.displayName || shop?.name || "Tu Te Creator",
            creatorAvatar: shop?.avatar || null,
          }
        : null,
    };
  });

  const reviewed = products.filter((product) => product.reviewCount > 0);
  const reviewCount = reviewed.reduce((sum, product) => sum + product.reviewCount, 0);
  const shopRating = reviewCount > 0
    ? reviewed.reduce((sum, product) => sum + product.averageRating * product.reviewCount, 0) / reviewCount
    : null;

  return (
    <div className="min-h-screen bg-background">
      {/* 1. STOREFRONT HERO — shop branding, same style as the homepage */}
      <section className="hero-canvas relative overflow-hidden px-6 pb-12 pt-8 lg:pb-16 lg:pt-12 border-b border-white/40">
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-6 left-[8%] w-80 h-80 bg-gradient-to-br from-fgreen/20 via-fgreen/8 to-transparent rounded-full blur-3xl opacity-70" />
          <div className="absolute top-20 right-[12%] w-80 h-80 bg-gradient-to-tl from-tblue/15 via-transparent to-transparent rounded-full blur-3xl opacity-60" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            {/* Logo and shop name */}
            <div className="flex items-center gap-5">
              <div className="w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden glass border-2 border-white shadow-lg shrink-0 flex items-center justify-center bg-white/80">
                {creator?.avatar ? (
                  <img src={creator.avatar} alt={brandName} className="w-full h-full object-cover" />
                ) : (
                  <Building2 className="w-10 h-10 text-pgreen" />
                )}
              </div>

              <div>
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/60 px-3 py-1 text-xs font-bold text-pgreen shadow-sm">
                  <CheckCircle2 className="w-3.5 h-3.5 text-pgreen" />
                  <span>OFFICIAL STORE VERIFIED BY KYC</span>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-dblue drop-shadow-sm leading-tight">
                  {brandName}
                </h1>
                <p className="mt-1 text-sm sm:text-base text-gray-600 font-light max-w-xl">
                  {creator?.bio || campaign?.description?.slice(0, 160) || `Welcome to the official shop on ${platformBrandName}.`}
                </p>
              </div>
            </div>

            {/* Shop actions */}
            <div className="flex items-center gap-3 w-full md:w-auto">
              <Link
                href={creator?.id ? `/chat?userId=${creator.id}` : "/chat"}
                className="flex-1 md:flex-none px-6 py-3 rounded-2xl glass border border-white/80 text-dblue font-bold text-sm hover:bg-white/80 transition-all inline-flex items-center justify-center gap-2 shadow-sm"
              >
                <MessageCircle className="w-4 h-4 text-pgreen" />
                <span>Chat with Shop</span>
              </Link>
              {campaign && (
                <Link
                  href={`/campaigns/${campaign.slug || campaign.id}`}
                  className="flex-1 md:flex-none px-6 py-3 rounded-2xl gradient-green text-white font-bold text-sm hover:scale-105 transition-all inline-flex items-center justify-center gap-2 shadow-md shadow-green-500/20"
                >
                  <span>View original campaign</span>
                  <ExternalLink className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>

          {/* Shop trust stats */}
          <div className="mt-8 pt-6 border-t border-white/60 flex flex-wrap items-center gap-6 text-sm text-gray-600 font-semibold">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-pgreen" />
              <span>{products.length} products for sale</span>
            </div>
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
              <span>{shopRating == null ? "No reviews yet" : `${shopRating.toFixed(1)} / 5.0 (${reviewCount} reviews)`}</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-pgreen" />
              <span>7-day escrow buyer protection</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PRODUCT LIST — reuse ProductsMarketplaceClient with this shop's products */}
      <ProductsMarketplaceClient initialProducts={products} />
    </div>
  );
}

