import { prisma } from "@/lib/prisma";
import ProductsMarketplaceClient, { MarketplaceProduct } from "@/components/products/ProductsMarketplaceClient";
import { buildSocialMetadata } from "@/lib/seo";
import { getBrandConfig } from "@/lib/brand-config";
import { asStringList, campaignExcerpt } from "@/lib/campaign-helpers";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { brandName } = await getBrandConfig();
  return buildSocialMetadata({
    title: `${brandName} Creative Market — Transparent Shopping & 7-Day Escrow Protection`,
    description:
      "Explore creative products from successful crowdfunding projects in Vietnam. Pay with VietQR Napas 24/7, with the Escrow fund holding the money for 7 days.",
    path: "/products",
    brandName,
  });
}

export default async function ProductsPage() {
  // Query every active commercial product / reward
  const rewards = await prisma.rewards.findMany({
    where: { isActive: true },
    select: {
      id: true,
      title: true,
      description: true,
      minAmount: true,
      maxAmount: true,
      stock: true,
      productImages: true,
      isPreorder: true,
      deliveryDate: true,
      campaigns: {
        select: {
          id: true,
          title: true,
          category: true,
          tags: true,
          users: { select: { name: true, displayName: true, avatar: true, location: true } },
        },
      },
      product_reviews: { select: { rating: true } },
      _count: { select: { pledges: { where: { status: "SUCCESS" } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 60,
  });

  const products: MarketplaceProduct[] = rewards.map((r) => {
    const reviews = r.product_reviews || [];
    const avgRating =
      reviews.length > 0
        ? reviews.reduce((sum, item) => sum + (item.rating || 5), 0) / reviews.length
        : 5;

    return {
      id: r.id,
      title: r.title,
      description: campaignExcerpt(r.description, 180),
      price: Number(r.minAmount) || 0,
      originalPrice: r.maxAmount ? Number(r.maxAmount) : null,
      stock: r.stock,
      images: asStringList(r.productImages),
      isPreorder: r.isPreorder,
      deliveryDate: r.deliveryDate ? r.deliveryDate.toISOString() : null,
      averageRating: avgRating,
      reviewCount: reviews.length,
      soldCount: r._count?.pledges || 0,
      category: r.campaigns?.category || null,
      tags: asStringList(r.campaigns?.tags),
      location: r.campaigns?.users?.location || null,
      campaign: r.campaigns
        ? {
            id: r.campaigns.id,
            title: r.campaigns.title,
            creatorName: r.campaigns.users?.displayName || r.campaigns.users?.name || "Tu Te Creator",
            creatorAvatar: r.campaigns.users?.avatar || null,
          }
        : null,
    };
  });

  return <ProductsMarketplaceClient initialProducts={products} />;
}

