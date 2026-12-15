import Link from "next/link";
import prisma from "@/lib/prisma";
import { Rocket } from "lucide-react";
import { buildSocialMetadata } from "@/lib/seo";
import { getBrandConfig } from "@/lib/brand-config";
import T from "@/i18n/T";
import CatalogLabel from "@/i18n/CatalogLabel";
import { CampaignGrid } from "@/components/campaigns/CampaignGrid";
import { CampaignLookupForm } from "@/components/campaigns/CampaignSearchBar";
import { toCampaignListItem, jsonTagContains, campaignCardSelect } from "@/lib/campaign-helpers";

import { MAIN_CATEGORIES } from "@/types/taxonomy";

const CATEGORY_CHIPS = MAIN_CATEGORIES.filter((item) => item !== "Kinh doanh" && item !== "Khẩn cấp & Từ thiện");

const PAGE_SIZE = 12;

export async function generateMetadata() {
  const { brandName } = await getBrandConfig();
  return buildSocialMetadata({
    title: "Explore campaigns",
    description: `Open fundraisers on ${brandName}. Back ideas, causes, and kind products.`,
    path: "/campaigns",
    brandName,
  });
}

export default async function CampaignsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; tags?: string | string[]; page?: string }>;
}) {
  const params = await searchParams;
  const category = params.category?.trim() || "";
  const q = params.q?.trim() || "";
  const page = Math.max(1, Number(params.page) || 1);
  const tags = (Array.isArray(params.tags) ? params.tags : params.tags ? [params.tags] : [])
    .flatMap((value) => value.split(","))
    .map((tag) => tag.trim())
    .filter(Boolean);
  const tagFilters = tags
    .map((tag) => jsonTagContains(tag))
    .filter((token) => token.length > 2)
    .map((token) => ({ tags: { contains: token } }));
  const textFilter = q
    ? { OR: [{ title: { contains: q } }, { description: { contains: q } }] }
    : null;
  const tagFilter = tagFilters.length ? { OR: tagFilters } : null;
  const where = {
    status: "ACTIVE" as const,
    ...(category ? { category } : {}),
    ...(textFilter && tagFilter ? { AND: [textFilter, tagFilter] } : textFilter || tagFilter || {}),
  };
  let items: ReturnType<typeof toCampaignListItem>[] = [];
  let total = 0;
  try {
    const [count, campaigns] = await Promise.all([
      prisma.campaigns.count({ where }),
      prisma.campaigns.findMany({
        where,
        select: {
          ...campaignCardSelect,
          users: { select: { name: true, displayName: true, avatar: true, status: true } },
          _count: {
            select: {
              pledges: { where: { status: "SUCCESS" } },
              campaign_followers: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
    ]);
    total = count;
    items = campaigns.map(toCampaignListItem);
  } catch (error) {
    console.error("[CAMPAIGNS] database unavailable", error);
  }
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageHref = (nextPage: number) => {
    const search = new URLSearchParams();
    if (category) search.set("category", category);
    if (q) search.set("q", q);
    for (const tag of tags) search.append("tags", tag);
    if (nextPage > 1) search.set("page", String(nextPage));
    const query = search.toString();
    return query ? `/campaigns?${query}` : "/campaigns";
  };

  return (
    <div className="min-h-screen bg-white">
      <section className="page-canvas pt-10 pb-16 px-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div
            className="absolute top-10 left-[5%] w-96 h-96 bg-gradient-to-br from-fgreen/20 via-fgreen/8 to-transparent rounded-full blur-3xl opacity-70"
            style={{ animation: 'pulse 8s ease-in-out infinite' }}
          />
          <div
            className="absolute top-32 right-[8%] w-80 h-80 bg-gradient-to-tl from-tblue/15 via-transparent to-transparent rounded-full blur-3xl opacity-60"
            style={{ animation: 'pulse 10s ease-in-out 2s infinite' }}
          />
        </div>

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-12">
            <h1 className="font-display font-black text-5xl lg:text-6xl text-dblue mb-4" style={{ lineHeight: '1.3' }}>
              <T k="catalog.exploreTitle1" /> <span className="text-transparent bg-clip-text bg-gradient-to-r from-pgreen via-fgreen to-tblue"><T k="catalog.ideasTitle2" /></span>
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              <T k="catalog.ideasSub" />
            </p>
          </div>

          <div className="max-w-2xl mx-auto space-y-4">
            <CampaignLookupForm category={category} query={q} />
            <div className="flex gap-3 justify-center flex-wrap">
              <Link
                href="/campaigns"
                data-btn-type={!category ? "gradient" : undefined}
                className={`px-5 py-2 text-xs font-bold uppercase tracking-wider rounded-full whitespace-nowrap transition ${!category ? "gradient-green shadow-md" : "btn-outline"}`}
                style={!category ? { color: "var(--app-btn-gradient-active-fg, var(--app-btn-gradient-fg, #ffffff))" } : undefined}
              >
                <T k="catalog.all" />
              </Link>
              {CATEGORY_CHIPS.map((item) => {
                const isCat = category === item;
                return (
                  <Link
                    key={item}
                    href={`/campaigns?category=${encodeURIComponent(item)}`}
                    data-btn-type={isCat ? "gradient" : undefined}
                    className={`px-5 py-2 text-xs font-bold uppercase tracking-wider rounded-full whitespace-nowrap transition ${isCat ? "gradient-green shadow-md" : "btn-outline"}`}
                    style={isCat ? { color: "var(--app-btn-gradient-active-fg, var(--app-btn-gradient-fg, #ffffff))" } : undefined}
                  >
                    <CatalogLabel kind="category" value={item} />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto py-16 px-6">
          {items.length > 0 ? (
            <>
              <CampaignGrid projects={items} railOnMobile />
              {totalPages > 1 ? (
                <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Pagination">
                  {page > 1 ? (
                    <Link href={pageHref(page - 1)} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-bold text-dblue hover:border-pgreen">
                      ←
                    </Link>
                  ) : (
                    <span className="rounded-full border border-gray-100 px-4 py-2 text-sm font-bold text-gray-300">←</span>
                  )}
                  <span className="text-sm font-semibold text-gray-500">{page} / {totalPages}</span>
                  {page < totalPages ? (
                    <Link href={pageHref(page + 1)} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-bold text-dblue hover:border-pgreen">
                      →
                    </Link>
                  ) : (
                    <span className="rounded-full border border-gray-100 px-4 py-2 text-sm font-bold text-gray-300">→</span>
                  )}
                </nav>
              ) : null}
            </>
          ) : (
            <div className="py-24 text-center glass rounded-3xl">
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
    </div>
  );
}
