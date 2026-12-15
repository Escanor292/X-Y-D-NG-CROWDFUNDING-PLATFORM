import { Suspense } from 'react';
import { BlogCard } from '@/components/blog/BlogCard';
import { BlogPostResponse } from '@/types/blog.types';
import { getBlogPostList } from '@/lib/blog/blog.service';
import { auth } from '@/lib/auth';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { buildSocialMetadata } from '@/lib/seo';
import { getBrandConfig } from '@/lib/brand-config';
import { BlogSearchForm } from '@/components/blog/BlogSearchForm';
import T from '@/i18n/T';

export async function generateMetadata() {
  const { brandName } = await getBrandConfig();
  return buildSocialMetadata({
    title: 'Blog',
    description: `Stories, announcements, and impact logs from the ${brandName} community.`,
    path: '/blog',
    brandName,
  });
}

async function getBlogPosts(searchParams: any) {
  try {
    const query = {
      page: parseInt(searchParams.page || '1'),
      limit: parseInt(searchParams.limit || '10'),
      search: searchParams.search || undefined,
      category: searchParams.category || undefined,
      tag: searchParams.tag || undefined,
      type: searchParams.type || undefined,
      sort: searchParams.sort || 'latest',
    };

    const [result, featuredResult] = await Promise.all([
      getBlogPostList(query),
      query.search ? Promise.resolve({ posts: [] }) : getBlogPostList({ featured: true, limit: 3 }),
    ]);

    return { posts: result.posts, total: result.total, page: result.page, limit: result.limit, featuredPosts: featuredResult.posts };
  } catch (error) {
    console.error('Error fetching blog posts:', error);
    return { posts: [], total: 0, page: 1, limit: 10, featuredPosts: [] };
  }
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const data = await getBlogPosts(params);
  const session = await auth();
  const search = (params.search || '').trim();
  const type = params.type;
  const sort = params.sort || 'latest';
  const tag = params.tag;
  const category = params.category;
  const blogHref = (next: { type?: string; search?: string; page?: number; sort?: string; tag?: string; category?: string }) => {
    const query = new URLSearchParams();
    const nextSearch = next.search ?? search;
    const nextType = next.type === undefined ? type : next.type;
    const nextSort = next.sort ?? sort;
    const nextTag = next.tag === undefined ? tag : next.tag;
    const nextCategory = next.category === undefined ? category : next.category;
    if (nextSearch) query.set('search', nextSearch);
    if (nextType) query.set('type', nextType);
    if (nextSort && nextSort !== 'latest') query.set('sort', nextSort);
    if (nextTag) query.set('tag', nextTag);
    if (nextCategory) query.set('category', nextCategory);
    if (next.page && next.page > 1) query.set('page', String(next.page));
    const qs = query.toString();
    return qs ? `/blog?${qs}` : '/blog';
  };

  return (
    <div className="min-h-screen bg-white">
      <section className="page-canvas relative z-20 overflow-visible px-6 pt-10 pb-16 md:pt-12 md:pb-16">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-[5%] top-10 h-80 w-80 rounded-full bg-gradient-to-br from-pgreen/20 via-pgreen/8 to-transparent blur-3xl opacity-70" />
          <div className="absolute right-[8%] top-32 h-80 w-80 rounded-full bg-gradient-to-tl from-tblue/15 via-transparent to-transparent blur-3xl opacity-60" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl overflow-visible">
          <div className="mb-10 text-center">
            <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-white/70 bg-white/55 px-5 py-2.5 text-xs font-bold text-pgreen shadow-lg backdrop-blur-md">
              <T k="blog.badge" />
            </div>
            <h1 className="font-display mb-5 font-black text-4xl text-dblue md:text-5xl lg:text-6xl">
              <T k="blog.title1" /> <span className="bg-gradient-to-r from-pgreen via-fgreen to-tblue bg-clip-text text-transparent"><T k="blog.title2" /></span> <T k="blog.title3" />
            </h1>
            <p className="mx-auto max-w-3xl text-lg leading-relaxed text-gray-600">
              <T k="blog.sub" />
            </p>
          </div>
          <BlogSearchForm defaultSearch={search} type={type} sort={sort} tag={tag} />
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-display mb-2 font-bold text-2xl text-dblue md:text-3xl"><T k="blog.explore" /></h2>
            <p className="text-gray-600">
              {search
                ? <T k="blog.exploreSearch" vars={{ q: search, n: data.total }} />
                : <T k="blog.exploreSub" />}
            </p>
          </div>

          {session?.user && (
            <Link
              href="/blog/editor"
              data-btn-type="gradient"
              className="inline-flex items-center gap-2 rounded-2xl gradient-green px-6 py-3 font-bold transition-all hover:shadow-lg hover:shadow-green-200"
              style={{ color: "var(--app-btn-gradient-active-fg, var(--app-btn-gradient-fg, #ffffff))" }}
            >
              <Plus className="h-5 w-5" />
              <T k="blog.write" />
            </Link>
          )}
        </div>

        {data.featuredPosts && data.featuredPosts.length > 0 && !search && !tag && !category && (
          <div className="mb-12">
            <h3 className="mb-4 flex items-center gap-2 font-display font-bold text-xl text-dblue">
              <span className="h-2 w-2 rounded-full bg-pgreen"></span>
              <T k="blog.featured" />
            </h3>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {data.featuredPosts.map((post: BlogPostResponse) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>
          </div>
        )}

        <Suspense fallback={<BlogGridSkeleton />}>
          {data.posts.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {data.posts.map((post: BlogPostResponse) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <div className="py-16 text-center">
              <h3 className="mb-2 font-display text-2xl font-semibold text-dblue">
                {search ? <T k="blog.emptySearch" /> : tag ? 'No posts with this tag' : <T k="blog.empty" />}
              </h3>
              <p className="mx-auto mb-6 max-w-md text-gray-600">
                {search
                  ? <T k="blog.emptySearchHint" vars={{ q: search }} />
                  : tag
                    ? `No posts tagged #${tag.replace(/-/g, ' ')} yet.`
                    : <T k="blog.emptyHint" />}
              </p>
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 rounded-2xl gradient-green px-6 py-3 font-bold text-white transition-all hover:shadow-lg hover:shadow-green-200"
              >
                <T k="home.ctaExplore" />
              </Link>
            </div>
          )}
        </Suspense>

        {data.total > data.limit && (
          <div className="mt-8 flex justify-center gap-2">
            {Array.from({ length: Math.ceil(data.total / data.limit) }, (_, i) => i + 1).map(
              (page) => (
                <a
                  key={page}
                  href={blogHref({ page })}
                  className={`rounded-full px-4 py-2 font-medium transition-colors ${
                    page === data.page
                      ? 'bg-pgreen text-white'
                      : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {page}
                </a>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function BlogGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
          <div className="h-48 w-full animate-pulse bg-gray-200" />
          <div className="space-y-3 p-6">
            <div className="h-4 w-1/4 animate-pulse rounded bg-gray-200" />
            <div className="h-6 animate-pulse rounded bg-gray-200" />
            <div className="h-4 animate-pulse rounded bg-gray-200" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-gray-200" />
          </div>
        </div>
      ))}
    </div>
  );
}
