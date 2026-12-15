"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  Package,
  ShieldCheck,
  RotateCcw,
  Headphones,
  CheckCircle2,
  ArrowRight,
  Rocket,
} from "lucide-react";
import ShopeeProductCard, { type ShopeeCardProduct } from "@/components/products/ShopeeProductCard";
import { useI18n } from "@/i18n";

export interface MarketplaceProduct {
  id: string;
  title: string;
  description?: string | null;
  price: number;
  originalPrice?: number | null;
  stock?: number | null;
  images: string[];
  isPreorder?: boolean;
  deliveryDate?: string | null;
  averageRating: number;
  reviewCount: number;
  soldCount: number;
  category?: string | null;
  tags?: string[];
  location?: string | null;
  campaign?: {
    id: string;
    title: string;
    creatorName: string;
    creatorAvatar?: string | null;
  } | null;
}

const FEATURED_TAGS = [
  "fresh vegetables",
  "solar power",
  "cuisine",
  "village",
  "books",
  "board game",
  "community kitchen",
  "market fair",
  "clean water",
  "scholarship",
];

const PREORDER = "preorder";

function toShopeeCard(product: MarketplaceProduct): ShopeeCardProduct {
  const images = (product.images || []).filter((image) => image && image !== "/placeholder.png");
  return {
    id: product.id,
    title: product.title,
    description: product.description,
    minAmount: product.price,
    maxAmount: product.originalPrice,
    stock: product.stock,
    productImages: images,
    campaignTitle: product.campaign?.title || null,
    campaignId: product.campaign?.id || null,
    isPreorder: product.isPreorder,
    deliveryDate: product.deliveryDate,
    averageRating: product.averageRating,
    reviewCount: product.reviewCount,
    soldCount: product.soldCount,
    location: product.location || null,
  };
}

export default function ProductsMarketplaceClient({
  initialProducts = [],
}: {
  initialProducts: MarketplaceProduct[];
}) {
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedTag, setSelectedTag] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc" | "rating">("newest");

  const categories = useMemo(() => {
    const found = new Set<string>();
    for (const product of initialProducts) {
      if (product.category) found.add(product.category);
    }
    return Array.from(found).sort((a, b) => a.localeCompare(b, "vi"));
  }, [initialProducts]);

  const tags = useMemo(() => {
    const found = new Set<string>();
    for (const product of initialProducts) {
      for (const tag of product.tags || []) found.add(tag);
    }
    return FEATURED_TAGS.filter((tag) => found.has(tag));
  }, [initialProducts]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    return initialProducts
      .filter((p) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = p.title.toLowerCase().includes(q);
          const matchCreator = p.campaign?.creatorName.toLowerCase().includes(q);
          const matchCampaign = p.campaign?.title.toLowerCase().includes(q);
          const matchLocation = (p.location || "").toLowerCase().includes(q);
          const matchTag = (p.tags || []).some((tag) => tag.toLowerCase().includes(q));
          const matchCategory = (p.category || "").toLowerCase().includes(q);
          if (!matchTitle && !matchCreator && !matchCampaign && !matchLocation && !matchTag && !matchCategory) return false;
        }

        if (selectedCategory === PREORDER && !p.isPreorder) return false;
        if (selectedCategory !== "all" && selectedCategory !== PREORDER && p.category !== selectedCategory) return false;
        if (selectedTag && !(p.tags || []).includes(selectedTag)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price_asc") return a.price - b.price;
        if (sortBy === "price_desc") return b.price - a.price;
        if (sortBy === "rating") return b.averageRating - a.averageRating;
        return 0; // Keep the original order (newest)
      });
  }, [initialProducts, searchQuery, selectedCategory, selectedTag, sortBy]);

  return (
    <div className="min-h-screen bg-background">
      {/* 1. HERO BANNER — same style as the homepage HeroSection */}
      <section className="hero-canvas relative overflow-hidden px-6 pb-12 pt-8 lg:pb-16 lg:pt-12 border-b border-white/40">
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div
            className="absolute top-6 left-[6%] w-96 h-96 bg-gradient-to-br from-fgreen/20 via-fgreen/8 to-transparent rounded-full blur-3xl opacity-70 dark:opacity-30"
            style={{ animation: "pulse 8s ease-in-out infinite" }}
          />
          <div
            className="absolute top-20 right-[10%] w-80 h-80 bg-gradient-to-tl from-tblue/15 via-transparent to-transparent rounded-full blur-3xl opacity-60 dark:opacity-25"
            style={{ animation: "pulse 10s ease-in-out 2s infinite" }}
          />
          <div className="absolute -bottom-24 left-1/3 w-96 h-96 bg-gradient-to-tr from-pgreen/15 via-transparent to-transparent rounded-full blur-3xl opacity-50 dark:opacity-20" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl">
          <div className="max-w-3xl">
            {/* Pill Badge */}
            <div className="mb-4 inline-flex items-center gap-2.5 rounded-full border border-white/70 bg-white/60 px-4 py-2 text-xs font-bold text-pgreen shadow-md backdrop-blur-md dark:bg-white/10 dark:border-white/10">
              <div className="h-3 w-3 shrink-0 animate-pulse rounded-full bg-pgreen" />
              <span>{t("shop.badge")}</span>
            </div>

            {/* Homepage-style headline */}
            <h1 className="mb-6 font-display text-4xl font-black text-dblue dark:text-slate-100 sm:text-5xl lg:text-6xl" style={{ lineHeight: 1.28 }}>
              <span className="block pb-2">{t("shop.title1")}</span>
              <span className="mt-1 block">
                <span className="bg-gradient-to-r from-pgreen via-fgreen to-tblue bg-clip-text text-transparent">
                  {t("shop.title2")}
                </span>
              </span>
            </h1>

            <p className="mb-8 text-base sm:text-lg font-light leading-relaxed text-gray-700 dark:text-slate-300">
              {t("shop.sub")}
            </p>

            {/* Quick Stats Banner */}
            <div className="flex flex-wrap items-center gap-6 text-sm text-gray-600 dark:text-slate-400 font-medium">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-pgreen" />
                <span>{t("shop.escrow")}</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-pgreen" />
                <span>{t("shop.authentic")}</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-pgreen" />
                <span>{t("shop.pay")}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SEARCH AND FILTERS — glassmorphism */}
      <section className="sticky top-16 z-30 px-6 py-4 backdrop-blur-md bg-white/75 border-b border-gray-200/60 dark:bg-slate-900/80 dark:border-white/10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Search box */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("shop.search")}
              className="w-full pl-12 pr-4 py-2.5 rounded-2xl glass border border-white/80 focus:border-pgreen focus:ring-2 focus:ring-pgreen/20 outline-none text-sm font-medium transition dark:bg-white/5 dark:border-white/10"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600 px-2 py-1"
              >
                {t("shop.clear")}
              </button>
            )}
          </div>

          {/* Sort and result count */}
          <div className="flex items-center justify-between md:justify-end gap-3">
            <span className="text-xs font-semibold text-gray-500 whitespace-nowrap">
              {t("product.found")} <strong className="text-pgreen">{filteredProducts.length}</strong> {t("product.items")}
            </span>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-gray-400 hidden sm:block" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3.5 py-2 rounded-xl glass border border-white/80 text-xs font-semibold text-gray-700 outline-none cursor-pointer focus:border-pgreen dark:bg-slate-800 dark:border-white/10 dark:text-slate-200"
              >
                <option value="newest">{t("product.sortNew")}</option>
                <option value="price_asc">{t("product.sortPriceAsc")}</option>
                <option value="price_desc">{t("product.sortPriceDesc")}</option>
                <option value="rating">{t("product.sortRating")}</option>
              </select>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-3 space-y-2">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {[{ id: "all", label: t("product.all") }, { id: PREORDER, label: t("product.preorder") }, ...categories.map((item) => ({ id: item, label: item }))].map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  data-btn-type={isActive ? "gradient" : undefined}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "gradient-green shadow-md shadow-green-500/20"
                      : "btn-outline"
                  }`}
                  style={isActive ? { color: "var(--app-btn-gradient-active-fg, var(--app-btn-gradient-fg, #ffffff))" } : undefined}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedTag("")}
                className={`px-3 py-1 rounded-full text-[0.6875rem] font-bold whitespace-nowrap ${
                  !selectedTag ? "bg-dblue text-white" : "bg-white text-gray-500 border border-gray-200"
                }`}
              >
                {t("shop.allTags")}
              </button>
              {tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(selectedTag === tag ? "" : tag)}
                  className={`px-3 py-1 rounded-full text-[0.6875rem] font-bold whitespace-nowrap ${
                    selectedTag === tag ? "bg-pgreen text-white" : "bg-white text-gray-600 border border-gray-200 hover:border-pgreen hover:text-pgreen"
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="py-8 sm:py-12 px-3 sm:px-6">
        <div className="max-w-7xl mx-auto">
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {filteredProducts.map((product) => (
                <ShopeeProductCard key={product.id} product={toShopeeCard(product)} />
              ))}
            </div>
          ) : (
            <div className="py-24 text-center glass rounded-3xl max-w-xl mx-auto">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6 dark:bg-white/5">
                <Package className="text-gray-400 w-10 h-10" />
              </div>
              <h3 className="text-xl font-bold font-display text-dblue mb-2 dark:text-slate-100">
                {t("shop.emptyTitle")}
              </h3>
              <p className="text-gray-500 text-sm mb-6 max-w-sm mx-auto">
                {t("shop.emptySub")}
              </p>
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("all");
                  setSelectedTag("");
                }}
                data-btn-type="gradient"
                className="px-6 py-2.5 rounded-xl gradient-green text-sm font-bold shadow-md hover:scale-105 transition"
                style={{ color: "var(--app-btn-gradient-active-fg, var(--app-btn-gradient-fg, #ffffff))" }}
              >
                {t("shop.emptyCta")}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 4. SHOPPING PROMISES — mirrors WhyUsSection */}
      <section className="py-16 px-6 gradient-warm relative overflow-hidden border-t border-gray-100 dark:border-white/10">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="font-display font-bold text-3xl lg:text-4xl text-dblue mb-3 dark:text-slate-100">
              {t("shop.promiseTitle")}
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto text-base dark:text-slate-300">
              {t("shop.promiseSub")}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="glass rounded-3xl p-6 text-center card-hover group">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-pgreen/20 to-pgreen/10 flex items-center justify-center mb-4 group-hover:scale-110 transition duration-300">
                <ShieldCheck className="w-7 h-7 text-pgreen" />
              </div>
              <h3 className="font-display font-bold text-dblue text-base mb-2 dark:text-slate-100">
                {t("shop.p1t")}
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed dark:text-slate-400">
                {t("shop.p1d")}
              </p>
            </div>

            <div className="glass rounded-3xl p-6 text-center card-hover group">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-tblue/20 to-tblue/10 flex items-center justify-center mb-4 group-hover:scale-110 transition duration-300">
                <Package className="w-7 h-7 text-tblue" />
              </div>
              <h3 className="font-display font-bold text-dblue text-base mb-2 dark:text-slate-100">
                {t("shop.p2t")}
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed dark:text-slate-400">
                {t("shop.p2d")}
              </p>
            </div>

            <div className="glass rounded-3xl p-6 text-center card-hover group">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-fgreen/20 to-fgreen/10 flex items-center justify-center mb-4 group-hover:scale-110 transition duration-300">
                <RotateCcw className="w-7 h-7 text-fgreen" />
              </div>
              <h3 className="font-display font-bold text-dblue text-base mb-2 dark:text-slate-100">
                {t("shop.p3t")}
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed dark:text-slate-400">
                {t("shop.p3d")}
              </p>
            </div>

            <div className="glass rounded-3xl p-6 text-center card-hover group">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-ebrown/20 to-ebrown/10 flex items-center justify-center mb-4 group-hover:scale-110 transition duration-300">
                <Headphones className="w-7 h-7 text-ebrown" />
              </div>
              <h3 className="font-display font-bold text-dblue text-base mb-2 dark:text-slate-100">
                {t("shop.p4t")}
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed dark:text-slate-400">
                {t("shop.p4d")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. CTA — for creators who want to open a shop */}
      <section className="py-16 px-6">
        <div className="max-w-5xl mx-auto rounded-3xl gradient-green p-8 sm:p-12 lg:p-16 text-center text-white relative overflow-hidden group shadow-xl">
          <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 group-hover:scale-110 transition duration-500 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-60 h-60 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2 group-hover:scale-125 transition duration-500 pointer-events-none" />

          <h2 className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl mb-4 relative z-10">
            {t("shop.ctaTitle")}
          </h2>
          <p className="text-white/90 mb-8 text-base sm:text-lg relative z-10 max-w-2xl mx-auto font-light">
            {t("shop.ctaSub")}
          </p>
          <div className="relative z-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/campaigns/create"
              className="dark-keep px-8 py-3.5 rounded-2xl bg-white text-pgreen font-bold text-sm sm:text-base hover:shadow-2xl hover:shadow-white/40 transition-all inline-flex items-center gap-2 group/btn"
            >
              <Rocket className="w-4 h-4 text-pgreen" />
              <span>{t("shop.ctaCreate")}</span>
              <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition" />
            </Link>
            <Link
              href="/dashboard/creator/channels"
              className="px-8 py-3.5 rounded-2xl glass border border-white/60 text-white font-bold text-sm sm:text-base hover:bg-white/20 transition-all inline-flex items-center gap-2"
            >
              <span>{t("shop.ctaChannels")}</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

