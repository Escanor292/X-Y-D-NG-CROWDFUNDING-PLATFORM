/**
 * Product detail page
 * - Campaign product → fundraising layout (progress, pledge now)
 * - Standalone product → storefront layout
 */

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  ShieldCheck,
  Package,
  RotateCcw,
  Users,
  FolderOpen,
  Share2,
  Check,
  Calendar,
  Layers,
  Star,
} from 'lucide-react';
import prisma from '@/lib/prisma';
import { formatVND } from '@/lib/utils';
import { auth } from '@/lib/auth';
import ProductGallery from '@/components/products/ProductGallery';
import { ProductQuickEdit } from '@/components/products/ProductQuickEdit';
import { AddToCartButton } from '@/components/products/AddToCartButton';
import ReportButton from '@/components/report/ReportButton';
import { ProductPurchaseButton } from '@/components/products/ProductPurchaseButton';
import CampaignRewardDonationButton from '@/components/products/CampaignRewardDonationButton';
import QuickAddToCartButton from '@/components/products/QuickAddToCartButton';
import ProductReviews from '@/components/products/ProductReviews';
import { absoluteUrl, buildSocialMetadata } from '@/lib/seo';
import { loadTierBenefits, memberProductAccess } from '@/lib/membership-benefits';

function daysBetween(a: Date, b: Date): number {
  return Math.ceil((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ rewardId: string }>;
}): Promise<Metadata> {
  const { rewardId } = await params;
  const reward = await prisma.rewards.findUnique({
    where: { id: rewardId },
    select: { title: true, description: true, productImages: true, isActive: true, updatedAt: true },
  });
  if (!reward || !reward.isActive) {
    return { title: 'Products', robots: { index: false, follow: false } };
  }
  return buildSocialMetadata({
    title: reward.title,
    description: reward.description,
    path: `/products/${rewardId}`,
    image: reward.productImages?.[0],
    modifiedTime: reward.updatedAt.toISOString(),
  });
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ rewardId: string }>;
}) {
  const { rewardId } = await params;

  const reward = await prisma.rewards.findUnique({
    where: { id: rewardId },
    include: {
      campaigns: {
        include: {
          users: { select: { id: true, name: true, avatar: true } },
          projects: { select: { id: true, title: true } },
          pledges: {
            where: { status: 'SUCCESS' },
            select: { amount: true },
            orderBy: { amount: 'desc' },
            take: 1,
          },
          _count: {
            select: {
              pledges: { where: { status: 'SUCCESS' } },
            },
          },
        },
      },
      projects: true,
      _count: {
        select: {
          pledges: { where: { status: 'SUCCESS' } },
          product_reviews: true,
        },
      },
    },
  });

  if (!reward) return notFound();

  const reviewSummary = await prisma.product_reviews.aggregate({
    where: { rewardId: reward.id },
    _avg: { rating: true },
    _count: { _all: true },
  });
  const soldCount = (reward as any)._count?.pledges ?? 0;
  const reviewCount = reviewSummary._count._all;
  const averageRating = reviewSummary._avg.rating ?? 0;

  const campaign = (reward as any).campaigns as any;
  const campaignProject = campaign?.projects || null;
  const project = (reward as any).projects;
  const relatedProject = campaignProject || project;
  // Creator id for contact (safe whether or not the product is on a campaign)
  const contactUserId =
    campaign?.users?.id ||
    campaign?.creatorId ||
    project?.creatorId;
  const images: string[] = typeof reward.productImages === 'string'
    ? (() => {
        try {
          const parsed = JSON.parse(reward.productImages);
          return Array.isArray(parsed) ? parsed : [reward.productImages];
        } catch {
          return reward.productImages ? [reward.productImages] : [];
        }
      })()
    : Array.isArray(reward.productImages)
    ? (reward.productImages as string[])
    : [];
  const hasDiscount =
    reward.maxAmount && Number(reward.maxAmount) > Number(reward.minAmount);
  const discountPercent = hasDiscount
    ? Math.round(
        ((Number(reward.maxAmount!) - Number(reward.minAmount)) /
          Number(reward.maxAmount!)) *
          100
      )
    : 0;

  const shareUrl = absoluteUrl(`/products/${reward.id}`);

  // Owner check (for in-place quick edit)
  const session = await auth();
  const currentUserId = (session?.user as any)?.id as string | undefined;
  const ownerIds = [
    campaign?.users?.id,
    campaign?.creatorId,
    campaignProject?.creatorId,
    project?.creatorId,
  ].filter(Boolean);
  const isOwner = Boolean(currentUserId && ownerIds.includes(currentUserId));
  const isAdmin = (session?.user as any)?.role === 'ADMIN' || (session?.user as any)?.isAdmin === true;
  const offer = await memberProductAccess({
    userId: currentUserId,
    creatorId: contactUserId,
    rewardId: reward.id,
    listPrice: Number(reward.minAmount),
    isOwner,
  });
  const shownPrice = offer.discountPercent > 0 ? offer.payable : Number(reward.minAmount);
  let memberDiscountOffered = false;
  if (contactUserId && offer.discountPercent <= 0 && offer.gate !== "PRODUCT") {
    const openTiers = await prisma.support_tiers.findMany({
      where: { creatorId: contactUserId, isActive: true },
      select: { id: true },
    });
    const benefitMap = await loadTierBenefits(openTiers.map((tier) => tier.id));
    memberDiscountOffered = [...benefitMap.values()].some((list) => list.includes("DISCOUNT"));
  }
  if (!reward.isActive && !isOwner && !isAdmin) {
    notFound();
  }

  // ---------- Mode 1: product on a campaign (fundraising) ----------
  if (campaign) {
    const totalRaised = campaign.currentAmount || 0;
    const goal = campaign.goalAmount || 1;
    const percent = Math.min(100, Math.round((totalRaised / goal) * 100));
    const daysLeft = campaign.endDate
      ? daysBetween(new Date(), new Date(campaign.endDate))
      : null;
    const topPledge = campaign.pledges[0];
    const backers = (campaign._count as any)?.pledges ?? 0;

    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6 flex-wrap">
            <a href="/" className="hover:text-pgreen">Home</a>
            <span>›</span>
              {campaignProject && (
                <>
                  <a href={`/projects/${campaignProject.id}`} className="hover:text-pgreen">
                    Project
                  </a>
                  <span>›</span>
                </>
              )}
            <a href={`/campaigns/${campaign.slug}`} className="hover:text-pgreen">
              {campaign.title}
            </a>
            <span>›</span>
            <span className="text-gray-700 font-medium">{reward.title}</span>
          </nav>

          <div className="bg-white rounded-3xl shadow-soft border border-gray-100 overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">
              {/* Product image */}
              <div className="relative min-h-[320px] lg:min-h-[420px] bg-gray-100">
                {images[0] ? (
                  <ProductGallery images={images} videoUrl={reward.productVideo} />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-gray-300">
                    <Package size={72} />
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="p-8 lg:p-10 flex flex-col">
                {/* Project and campaign links */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {relatedProject && (
                    <a
                      href={`/projects/${relatedProject.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-3 py-1.5 rounded-full hover:bg-blue-100 hover:border-blue-200 transition-colors"
                    >
                      <FolderOpen size={13} />
                      Project: {relatedProject.title}
                    </a>
                  )}
                  <a
                    href={`/campaigns/${campaign.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-pgreen bg-pgreen/10 border border-pgreen/20 px-3 py-1.5 rounded-full hover:bg-pgreen/15 hover:border-pgreen/30 transition-colors"
                  >
                    <Layers size={13} />
                    Campaign: {campaign.title}
                  </a>
                </div>

                <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-3">
                  {reward.title}
                </h1>

                <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-600">
                    <Star size={16} className="fill-amber-400 text-amber-400" />
                    {reviewCount > 0 ? averageRating.toFixed(1) : 'No reviews yet'}
                  </span>
                  <span className="text-gray-500">{reviewCount} reviews</span>
                  <span className="text-gray-300">|</span>
                  <span className="text-gray-600">{soldCount} sold</span>
                </div>

                {reward.isPreorder && (
                  <div className="mb-4 space-y-2">
                    <div className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-800">
                      <Calendar size={15} />
                      Pre-order
                      {reward.deliveryDate && ` · expected ${new Date(reward.deliveryDate).toLocaleDateString('vi-VN')}`}
                    </div>
                    <p className="text-xs text-gray-500">
                      Online deposit {reward.onlineDepositPercent}% · COD deposit {reward.codDepositPercent}% · the rest is paid with the method you chose.
                    </p>
                  </div>
                )}

                {reward.description && (
                  <p className="text-gray-600 leading-relaxed mb-5 text-sm">
                    {reward.description}
                  </p>
                )}

                {/* Price */}
                <div className="mb-5">
                  <div className="flex items-baseline gap-3">
                    <span className="text-3xl font-extrabold text-pgreen">
                      {formatVND(shownPrice)}
                    </span>
                    {hasDiscount && (
                      <>
                        <span className="text-lg text-gray-400 line-through">
                          {formatVND(reward.maxAmount!)}
                        </span>
                        <span className="text-xs font-bold text-white bg-red-500 px-2 py-0.5 rounded">
                          -{discountPercent}%
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Minimum contribution to receive this product
                  </p>
                  <MemberOfferNote offer={offer} listPrice={Number(reward.minAmount)} memberDiscountOffered={memberDiscountOffered} />
                </div>

                {/* Progress */}
                <div className="mb-6">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-bold text-gray-900">
                      {formatVND(totalRaised)}
                    </span>
                    <span className="font-bold text-pgreen">{percent}%</span>
                  </div>
                  <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-pgreen to-fgreen rounded-full transition-all"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-1.5">
                    <span>Goal: {formatVND(goal)}</span>
                    {daysLeft !== null && (
                      <span className="flex items-center gap-1">
                        <Calendar size={11} /> {daysLeft} days left
                      </span>
                    )}
                  </div>
                </div>

                {/* Highest pledge */}
                {topPledge && (
                  <div className="mb-6 p-4 rounded-2xl bg-cream/60 border border-pgreen/10">
                    <div className="text-xs font-semibold text-gray-500 mb-0.5">
                      Highest contribution for this reward
                    </div>
                    <div className="text-lg font-bold text-gray-900">
                      {formatVND(topPledge.amount)}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex w-full flex-wrap items-center gap-3 mt-auto">
                  {offer.canBuy ? (
                    <>
                  <QuickAddToCartButton
                    rewardId={reward.id}
                    title={reward.title}
                    image={images[0] || ''}
                    price={shownPrice}
                    campaignId={campaign.id}
                    isPreorder={reward.isPreorder}
                    deliveryDate={reward.deliveryDate?.toISOString() || null}
                    className="h-12 w-12 rounded-2xl"
                  />
                  <CampaignRewardDonationButton
                    campaignId={campaign.id}
                    campaignSlug={campaign.slug}
                    reward={{
                      id: reward.id,
                      title: reward.title,
                      description: reward.description,
                      minAmount: shownPrice,
                      estimatedDelivery: reward.deliveryDate?.toISOString() || null,
                      isPreorder: reward.isPreorder,
                      onlineDepositPercent: reward.onlineDepositPercent,
                      codDepositPercent: reward.codDepositPercent,
                      availability: reward.availability as any,
                      fulfillmentType: reward.fulfillmentType as any,
                      maxQuantity: reward.maxQuantity,
                    }}
                  />
                    </>
                  ) : (
                    <a href={contactUserId ? `/profile/${contactUserId}` : "/"} className="inline-flex items-center justify-center rounded-2xl bg-gray-900 px-5 py-3.5 text-sm font-bold text-white">
                      Members only. See plans
                    </a>
                  )}
                  <button
                    type="button"
                    data-share-button
                    data-url={shareUrl}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-white text-gray-700 border border-gray-200 font-semibold rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    <Share2 size={17} />
                    Share
                  </button>
                  <ReportButton
                    targetType="PRODUCT"
                    targetId={reward.id}
                    targetTitle={reward.title}
                  />
                </div>

                {/* Trust badges */}
                <div className="grid grid-cols-2 gap-3 mt-8 pt-6 border-t border-gray-100">
                  {[
                    { icon: ShieldCheck, title: 'Secure payment', sub: '100% secure' },
                    { icon: Package, title: 'Nationwide delivery', sub: 'Free shipping' },
                    { icon: RotateCcw, title: 'Easy returns', sub: 'Within 7 days' },
                    {
                      icon: Users,
                      title: 'Supporter community',
                      sub: `${backers} supporter`,
                    },
                  ].map(({ icon: Icon, title, sub }) => (
                    <div key={title} className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-pgreen/10 flex items-center justify-center flex-shrink-0">
                        <Icon size={16} className="text-pgreen" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-gray-900">{title}</div>
                        <div className="text-[0.6875rem] text-gray-500">{sub}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        <ProductReviews rewardId={reward.id} />
        <ShareScript />
        {isOwner && (
          <ProductQuickEdit
            product={{
              id: reward.id,
              title: reward.title,
              description: reward.description,
              minAmount: Number(reward.minAmount),
              maxAmount: reward.maxAmount ? Number(reward.maxAmount) : null,
              stock: reward.stock,
              maxQuantity: reward.maxQuantity,
              deliveryDate: reward.deliveryDate,
              isPreorder: reward.isPreorder,
              onlineDepositPercent: reward.onlineDepositPercent,
              codDepositPercent: reward.codDepositPercent,
              isActive: reward.isActive,
              productImages: images,
              productVideo: reward.productVideo,
              memberGate: offer.gate,
            }}
            isOwner={isOwner}
          />
        )}
      </div>
    );
  }

  // ---------- Mode 2: standalone product (storefront) ----------
  const stockText = reward.stock
    ? `${reward.stock} left`
    : 'Unlimited quantity';
  const deliveryText = reward.deliveryDate
    ? `Expected delivery: ${new Date(reward.deliveryDate).toLocaleDateString('vi-VN')}`
    : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6 flex-wrap">
          <a href="/" className="hover:text-pgreen">Home</a>
          <span>›</span>
          <span className="text-gray-700 font-medium">{reward.title}</span>
        </nav>

        <div className="bg-white rounded-3xl shadow-soft border border-gray-100 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">
            {/* Gallery */}
            <div className="relative min-h-[320px] lg:min-h-[420px] bg-gray-100">
              {images.length > 0 || reward.productVideo ? (
                <ProductGallery images={images} videoUrl={reward.productVideo} />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-gray-300">
                  <Package size={72} />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="p-8 lg:p-10 flex flex-col">
              {project && (
                <a
                  href={`/projects/${project.id}`}
                  className="inline-flex items-center gap-1.5 w-fit text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-3 py-1.5 rounded-full mb-3 hover:bg-blue-100 hover:border-blue-200 transition-colors"
                >
                  <FolderOpen size={13} />
                  Project: {project.title}
                </a>
              )}

              <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-4">
                {reward.title}
              </h1>

              <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-600">
                  <Star size={16} className="fill-amber-400 text-amber-400" />
                  {reviewCount > 0 ? averageRating.toFixed(1) : 'No reviews yet'}
                </span>
                <span className="text-gray-500">{reviewCount} reviews</span>
                <span className="text-gray-300">|</span>
                <span className="text-gray-600">{soldCount} sold</span>
              </div>

              {reward.isPreorder && (
                <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-800">
                  <Calendar size={15} /> Pre-order
                  {reward.deliveryDate ? ` · expected ${new Date(reward.deliveryDate).toLocaleDateString('vi-VN')}` : ''}
                </div>
              )}

              {/* Price */}
              <div className="mb-5 p-4 rounded-2xl bg-cream/50 border border-pgreen/10">
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-extrabold text-pgreen">
                    {formatVND(shownPrice)}
                  </span>
                  {hasDiscount && (
                    <>
                      <span className="text-lg text-gray-400 line-through">
                        {formatVND(reward.maxAmount!)}
                      </span>
                      <span className="text-xs font-bold text-white bg-red-500 px-2 py-0.5 rounded">
                        -{discountPercent}%
                      </span>
                    </>
                  )}
                </div>
                <MemberOfferNote offer={offer} listPrice={Number(reward.minAmount)} memberDiscountOffered={memberDiscountOffered} />
              </div>

              {/* Meta */}
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600 mb-5">
                <span className="flex items-center gap-1.5">
                  <Package size={15} className="text-pgreen" /> {stockText}
                </span>
                {reward.isPreorder && deliveryText && (
                  <span className="flex items-center gap-1.5 font-semibold text-amber-700">
                    <Calendar size={15} className="text-amber-600" /> Pre-order · {deliveryText}
                  </span>
                )}
                {((reward as any)._count?.pledges ?? 0) > 0 && (
                  <span className="flex items-center gap-1.5">
                    <Users size={15} className="text-pgreen" />{' '}
                    {(reward as any)._count.pledges} people received this
                  </span>
                )}
              </div>

              {reward.description && (
                <p className="text-gray-600 leading-relaxed mb-6 text-sm whitespace-pre-line">
                  {reward.description}
                </p>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-3 mt-auto">
                {offer.canBuy ? (
                  <>
                <AddToCartButton
                  rewardId={reward.id}
                  title={reward.title}
                  image={images[0] || ''}
                  price={Number(reward.minAmount)}
                  originalPrice={reward.maxAmount ? Number(reward.maxAmount) : undefined}
                  stock={reward.stock}
                  isPreorder={reward.isPreorder}
                  deliveryDate={reward.deliveryDate?.toISOString() || null}
                  contactUserId={contactUserId}
                  ownerName={campaign?.users?.name || 'Creator'}
                  campaignId={campaign?.id}
                  compact
                />
                <ProductPurchaseButton
                  rewardId={reward.id}
                  title={reward.title}
                  minAmount={shownPrice}
                  stock={reward.stock}
                  maxQuantity={reward.maxQuantity}
                  availability={reward.availability as any}
                  isPreorder={reward.isPreorder}
                  deliveryDate={reward.deliveryDate?.toISOString() || null}
                  onlineDepositPercent={reward.onlineDepositPercent}
                  codDepositPercent={reward.codDepositPercent}
                  fulfillmentType={reward.fulfillmentType as any}
                  campaignId={campaign?.id}
                />
                  </>
                ) : (
                  <a href={contactUserId ? `/profile/${contactUserId}` : "/"} className="inline-flex items-center justify-center rounded-2xl bg-gray-900 px-5 py-3.5 text-sm font-bold text-white">
                    Members only. See plans
                  </a>
                )}
                <button
                  type="button"
                  data-share-button
                  data-url={shareUrl}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-white text-gray-700 border border-gray-200 font-semibold rounded-xl hover:bg-gray-50 transition-colors"
                >
                  <Share2 size={17} />
                  Share
                </button>
                <ReportButton
                  targetType="PRODUCT"
                  targetId={reward.id}
                  targetTitle={reward.title}
                />
              </div>

              {/* Trust */}
              <div className="grid grid-cols-2 gap-3 mt-8 pt-6 border-t border-gray-100">
                {[
                  { icon: ShieldCheck, title: 'Secure payment', sub: '100% secure' },
                  { icon: Package, title: 'Nationwide delivery', sub: 'Free shipping' },
                  { icon: RotateCcw, title: 'Easy returns', sub: 'Within 7 days' },
                  { icon: Users, title: 'Sold', sub: `${soldCount} sold` },
                ].map(({ icon: Icon, title, sub }) => (
                  <div key={title} className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-pgreen/10 flex items-center justify-center flex-shrink-0">
                      <Icon size={16} className="text-pgreen" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-900">{title}</div>
                      <div className="text-[0.6875rem] text-gray-500">{sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <ProductReviews rewardId={reward.id} />
      <ShareScript />
      {isOwner && (
        <ProductQuickEdit
          product={{
            id: reward.id,
            title: reward.title,
            description: reward.description,
            minAmount: Number(reward.minAmount),
            maxAmount: reward.maxAmount ? Number(reward.maxAmount) : null,
            stock: reward.stock,
            maxQuantity: reward.maxQuantity,
            deliveryDate: reward.deliveryDate,
            isPreorder: reward.isPreorder,
            isActive: reward.isActive,
            productImages: images,
            productVideo: reward.productVideo,
            memberGate: offer.gate,
          }}
          isOwner={isOwner}
        />
      )}
    </div>
  );
}

/** Client script: share button (copy link) */
function MemberOfferNote({
  offer,
  listPrice,
  memberDiscountOffered = false,
}: {
  offer: { gate: string | null; canBuy: boolean; discountPercent: number; payable: number };
  listPrice: number;
  memberDiscountOffered?: boolean;
}) {
  if (!offer.gate && offer.discountPercent <= 0 && !memberDiscountOffered) return null;
  return (
    <div className="mt-2 space-y-1 text-sm text-dblue">
      {offer.discountPercent > 0 && offer.payable < listPrice && (
        <p className="font-bold">Member price applied. List price {formatVND(listPrice)}.</p>
      )}
      {memberDiscountOffered && offer.discountPercent <= 0 && (
        <p className="font-bold">A member plan with a discount takes 10% off the list price. You are not on that plan, so you are seeing the list price.</p>
      )}
      {offer.gate === "PRODUCT" && (
        <p className="font-bold">{offer.canBuy ? "You can buy member products." : "Only members can buy this product. The read-only plan does not unlock the buy button."}</p>
      )}
      {offer.gate === "HIGHRES" && <p>The original opens in your Library only for members allowed to download high resolution.</p>}
    </div>
  );
}

function ShareScript() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `
      document.querySelectorAll('[data-share-button]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const url = btn.getAttribute('data-url') || window.location.href;
          try {
            await navigator.clipboard.writeText(url);
            const original = btn.innerHTML;
            btn.innerHTML = '<svg width=17 height=17 viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg> Link copied';
            setTimeout(() => { btn.innerHTML = original; }, 2000);
          } catch (e) {
            prompt('Copy product link:', url);
          }
        });
      });
    `,
      }}
    />
  );
}
