// ============================================================
// Blog Detail Page
// ============================================================

import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { enUS } from 'date-fns/locale';
import { Eye, Clock } from 'lucide-react';
import { BlogInteractionBar } from '@/components/blog/BlogInteractionBar';
import { BlogPostResponse } from '@/types/blog.types';
import { BlogCommentSection } from '@/components/blog/BlogCommentSection';
import { Metadata } from 'next';
import RichTextRenderer from '@/components/shared/RichTextRenderer';
import { ProductBoxRenderer } from '@/components/shared/ProductBoxRenderer';
import { auth } from '@/lib/auth';
import BlogDetailPageClient from './BlogDetailPageClient';
import { JsonLd } from '@/components/seo/JsonLd';
import { absoluteUrl, buildSocialMetadata } from '@/lib/seo';
import { getBrandConfig } from '@/lib/brand-config';
import {
  getBlogPostBySlug,
  getBlogPostList,
  getMemberLockCard,
} from '@/lib/blog/blog.service';
import { memberHasBenefit } from '@/lib/membership-benefits';
import { benefitLabel, isContentGate, requiredContentBenefit } from '@/lib/membership-benefit-catalog';

/**
 * Fetch blog post directly from the service layer (no self-host HTTP fetch).
 * Returns { post, error } instead of throwing, so the page can render a
 * friendly error UI instead of crashing the server.
 */
async function getBlogPost(slug: string, currentUserId?: string) {
  try {
    const post = await getBlogPostBySlug(slug, currentUserId);
    const err: 'not-found' = 'not-found';
    if (!post) return { post: null, error: err };
    return { post, error: null as any };
  } catch (error: any) {
    console.error('[BLOG] Failed to fetch post:', error?.message || error);
    // Permission errors should show a friendly message, not crash
    const err: 'forbidden' | 'error' = error?.message?.includes('permission')
      ? 'forbidden'
      : 'error';
    return { post: null, error: err };
  }
}

async function getRelatedPosts(currentPostId: string) {
  try {
    const result = await getBlogPostList({ page: 1, limit: 3, sort: 'latest' });
    return result.posts.filter((post: any) => post.id !== currentPostId).slice(0, 3);
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { brandName } = await getBrandConfig();

  try {
    const { post } = await getBlogPost(slug);

    if (!post || post.status !== 'PUBLISHED' || (post.publishedAt && new Date(post.publishedAt).getTime() > Date.now())) {
      return {
        robots: {
          index: false,
          follow: false,
        },
      };
    }

    return buildSocialMetadata({
      title: post.title,
      description: post.excerpt || post.content,
      path: `/blog/${slug}`,
      image: post.coverImage,
      type: 'article',
      publishedTime: post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined,
      modifiedTime: new Date(post.updatedAt).toISOString(),
      authors: post.author?.name ? [post.author.name] : undefined,
      brandName,
    });
  } catch (error) {
    return {
      title: 'Blog',
      description: `News, stories, and updates from the ${brandName} crowdfunding community`,
    };
  }
}



export default async function BlogDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ xem?: string }>;
}) {
  const { slug } = await params;
  const { xem } = await searchParams;
  const session = await auth();
  const currentUserId = (session?.user as any)?.id;
  const { post, error } = await getBlogPost(slug, currentUserId);

  const isAuthor = !!currentUserId && post ? currentUserId === post.author?.id : false;

  if (error === 'not-found') {
    notFound();
  }

  if (error || !post) {
    const card = error === 'forbidden' ? await getMemberLockCard(slug) : null;
    if (card) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#04140C] px-6 text-white">
          <div className="max-w-lg text-center">
            <p className="text-xs font-black uppercase tracking-[0.35em] text-[#FFE56A]">Members</p>
            <h1 className="mt-4 font-display text-4xl font-black">{card.title}</h1>
            {card.excerpt ? <p className="mt-4 text-white/70">{card.excerpt}</p> : null}
            <p className="mt-6 text-sm leading-6 text-white/80">
              This post is locked. Only members with {benefitLabel(card.gate)} access can read it.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href={`/profile/${card.authorId}`} className="rounded-full bg-[#FFE56A] px-5 py-2.5 text-sm font-black text-[#04140C]">
                See {card.authorName}'s plans
              </Link>
              <Link href="/blog" className="rounded-full border border-white/30 px-5 py-2.5 text-sm font-bold">
                Back to Blog
              </Link>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-dblue mb-3">Could not load posts</h1>
          <p className="text-gray-600 mb-6">
            {error === 'forbidden'
              ? 'You don\'t have permission to view this post.'
              : 'Something went wrong while loading the post. Please try again later.'}
          </p>
          <div className="flex justify-center gap-3">
            <a
              href={`/blog/${slug}`}
              className="rounded-full gradient-green px-5 py-2.5 text-sm font-semibold text-white"
            >
              Try again
            </a>
            <Link
              href="/blog"
              className="rounded-full border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Back to the blog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const memberVisibility = post.visibility || "";
  const memberPost = memberVisibility === "MEMBERS" || memberVisibility.startsWith("MEMBERS:");
  const gateId = memberVisibility.startsWith("MEMBERS:") ? memberVisibility.slice("MEMBERS:".length) : "BLOG";
  const actor = session?.user as { role?: string; isAdmin?: boolean } | undefined;
  const isStaff = actor?.role === "ADMIN" || actor?.isAdmin === true;
  const entitled = !memberPost || isAuthor || Boolean(
    currentUserId && post.author?.id && await memberHasBenefit(
      currentUserId,
      post.author.id,
      requiredContentBenefit(isContentGate(gateId) ? gateId : "BLOG", post.publishedAt),
    ),
  );
  const locked = memberPost && !entitled && !(isStaff && xem === "quan-tri");
  if (locked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#04140C] px-6 text-white">
        <div className="max-w-lg text-center">
          <p className="text-xs font-black uppercase tracking-[0.35em] text-[#FFE56A]">Members</p>
          <h1 className="mt-4 font-display text-4xl font-black">{post.title}</h1>
          {post.excerpt ? <p className="mt-4 text-white/70">{post.excerpt}</p> : null}
          <p className="mt-6 text-sm leading-6 text-white/80">
            This post is locked. Only members with {benefitLabel(isContentGate(gateId) ? gateId : "BLOG")} access can read it.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {post.author?.id ? (
              <Link href={`/profile/${post.author.id}`} className="rounded-full bg-[#FFE56A] px-5 py-2.5 text-sm font-black text-[#04140C]">
                See member plans
              </Link>
            ) : null}
            {isStaff ? (
              <Link href={`/blog/${slug}?xem=quan-tri`} className="rounded-full border border-white/30 px-5 py-2.5 text-sm font-bold">
                Open because you are an admin
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  const relatedPosts = await getRelatedPosts(post.id);
  const relatedProject = post.project || post.campaign?.project;

  return (
    <BlogDetailPageClient post={post} isOwner={isAuthor}>
      <div className="min-h-screen bg-white">
        {/* Breadcrumbs */}
        <div className="border-b border-gray-200 bg-white">
          <div className="mx-auto max-w-4xl px-6 py-3">
            <nav className="flex items-center gap-2 text-sm text-gray-600">
              <Link href="/" className="hover:text-pgreen transition-colors">
                Home
              </Link>
              <span>/</span>
              <Link href="/blog" className="hover:text-pgreen transition-colors">
                Blog
              </Link>
              <span>/</span>
              <span className="max-w-xs truncate font-medium text-dblue">
                {post.title}
              </span>
            </nav>
          </div>
        </div>

        <article className="mx-auto max-w-4xl px-6 py-8">
          {/* Header */}
          <header className="mb-8">
            {post.status !== 'PUBLISHED' && (
              <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                Preview ({post.status === 'PENDING_REVIEW' ? 'pending review' : post.status === 'REJECTED' ? 'rejected' : 'draft'}). Not public yet.
              </div>
            )}
            {post.status === 'PUBLISHED' && post.publishedAt && new Date(post.publishedAt).getTime() > Date.now() && (
              <div className="mb-4 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
                This post goes public on {new Date(post.publishedAt).toLocaleString('vi-VN')}.
              </div>
            )}
            {/* Type Badge + context links — no wrap, truncate long text */}
            <div className="mb-4 flex items-center gap-2 overflow-hidden">
              <span className="shrink-0 rounded-full bg-pgreen/10 px-3 py-1 text-sm font-medium text-pgreen">
                {getTypeLabel(post.type)}
              </span>
              {relatedProject && (
                <Link
                  href={`/projects/${relatedProject.id}`}
                  className="inline-flex min-w-0 items-center rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700 hover:bg-blue-100 transition-colors"
                >
                  <span className="truncate">Project: {relatedProject.title}</span>
                </Link>
              )}
              {post.campaign && (
                <Link
                  href={`/campaigns/${post.campaign.slug}`}
                  className="inline-flex min-w-0 items-center rounded-full bg-pgreen/10 px-3 py-1 text-sm font-medium text-pgreen hover:bg-pgreen/20 transition-colors"
                >
                  <span className="truncate">Campaign: {post.campaign.title}</span>
                </Link>
              )}
            </div>

            {/* Title */}
            <h1 className="mb-4 font-display text-4xl font-bold leading-snug text-dblue md:text-5xl">
              {post.title}
            </h1>

            {/* Excerpt */}
            {post.excerpt && (
              <p className="mb-6 text-xl text-gray-600 leading-relaxed">
                {post.excerpt}
              </p>
            )}

            {/* Meta */}
            <div className="mb-4 flex items-center gap-4 text-sm text-gray-600">
              {post.author?.avatar && (
                <Image
                  src={post.author.avatar}
                  alt={post.author.name}
                  width={40}
                  height={40}
                  className="h-10 w-10 shrink-0 rounded-full object-cover"
                />
              )}
              <div>
                <div className="font-medium text-dblue">{post.author?.name}</div>
                <div className="flex items-center gap-2">
                  <span>
                    {post.publishedAt
                      ? formatDistanceToNow(new Date(post.publishedAt), {
                        addSuffix: true,
                        locale: enUS,
                      })
                      : 'Not published'}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {post.readingTimeMinutes} min read
                  </span>
                </div>
              </div>
            </div>

            {/* Stats & Actions — interactive like/bookmark */}
            <BlogInteractionBar
              slug={post.slug}
              postId={post.id}
              postTitle={post.title}
              postExcerpt={post.excerpt}
              initialLikeCount={post.likeCount ?? 0}
              initialIsLiked={post.isLiked ?? false}
              initialIsBookmarked={post.isBookmarked ?? false}
              viewCount={post.viewCount ?? 0}
            />
          </header>


          {/* Cover Image */}
          {post.coverImage && (
            <div className="relative mb-8 h-96 w-full overflow-hidden rounded-3xl">
              <Image
                src={post.coverImage}
                alt={post.title}
                fill
                className="object-cover"
              />
            </div>
          )}

          {/* Content */}
          <div className="mb-8">
            {post.content && (
              <>
                <RichTextRenderer content={post.content} />
                <ProductBoxRenderer />
              </>
            )}
            {post.richContent && (
              <div className="prose prose-lg max-w-none prose-headings:text-dblue prose-a:text-pgreen prose-strong:text-dblue">
                {post.richContent.blocks.map((block, index) => (
                  <RenderBlock key={index} block={block} />
                ))}
              </div>
            )}
          </div>

          {/* Tags */}
          {post.tags && post.tags.length > 0 && (
            <div className="mb-8 flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <a
                  key={tag.id}
                  href={`/blog?tag=${tag.slug}`}
                  className="rounded-full bg-cream px-3 py-1 text-sm text-gray-600 hover:bg-pgreen/10 hover:text-pgreen"
                >
                  #{tag.name}
                </a>
              ))}
            </div>
          )}

          {/* Author Card */}
          <div className="glass rounded-3xl border border-white/50 p-6 mb-8 shadow-sm">
            <div className="flex items-center gap-4">
              {post.author?.avatar && (
                <Image
                  src={post.author.avatar}
                  alt={post.author.name}
                  width={64}
                  height={64}
                  className="h-16 w-16 shrink-0 rounded-full object-cover"
                />
              )}
              <div className="flex-1">
                <h3 className="font-display text-lg font-semibold text-dblue">{post.author?.name}</h3>
                <p className="text-sm text-gray-600">Author</p>
              </div>
              {post.author && (
                <Link
                  href={`/profile/${post.author.id}`}
                  className="rounded-full bg-pgreen/10 px-4 py-2 text-sm font-medium text-pgreen hover:bg-pgreen/20"
                >
                  View profile
                </Link>
              )}
            </div>
          </div>

          {/* CTA Section */}
          {post.campaign && (
            <div className="mb-8 rounded-3xl border border-pgreen/20 bg-gradient-to-r from-pgreen/10 to-fgreen/10 p-8">
              <h3 className="mb-4 font-display text-2xl font-bold text-dblue">
                Support this campaign
              </h3>
              <p className="mb-6 text-gray-600">
                This post is part of the campaign "{post.campaign.title}".
                Contribute to help make the project real.
              </p>
              <div className="flex flex-col gap-4 sm:flex-row">
                <Link
                  href={`/campaigns/${post.campaign.slug}`}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl gradient-green px-6 py-3 font-bold text-white transition-all hover:shadow-lg hover:shadow-green-200"
                >
                  View campaign
                </Link>
                <Link
                  href={`/campaigns/${post.campaign.slug}/pledge?campaignId=${post.campaign.id}`}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-pgreen/30 bg-white px-6 py-3 font-semibold text-pgreen hover:bg-pgreen/10"
                >
                  Support now
                </Link>
              </div>
            </div>
          )}

          {/* Related Posts */}
          {relatedPosts && relatedPosts.length > 0 && (
            <div className="mb-8">
              <h3 className="mb-6 flex items-center gap-2 font-display text-2xl font-bold text-dblue">
                <span className="h-2 w-2 rounded-full bg-pgreen"></span>
                Related posts
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {relatedPosts.map((relatedPost: BlogPostResponse) => (
                  <Link
                    key={relatedPost.id}
                    href={`/blog/${relatedPost.slug}`}
                    className="overflow-hidden rounded-3xl border border-gray-200 bg-white transition-all hover:shadow-lg hover:border-pgreen/30"
                  >
                    {relatedPost.coverImage && (
                      <div className="relative h-48 w-full">
                        <Image
                          src={relatedPost.coverImage}
                          alt={relatedPost.title}
                          fill
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="p-4">
                      <h4 className="mb-2 line-clamp-2 font-semibold text-dblue">
                        {relatedPost.title}
                      </h4>
                      {relatedPost.excerpt && (
                        <p className="line-clamp-2 text-sm text-gray-600">
                          {relatedPost.excerpt}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Comments Section */}
          <BlogCommentSection postSlug={post.slug} />

          <JsonLd
            data={{
              '@context': 'https://schema.org',
              '@type': 'BlogPosting',
              headline: post.title,
              description: post.excerpt || '',
              image: post.coverImage,
              author: {
                '@type': 'Person',
                name: post.author?.name || '',
              },
              datePublished: post.publishedAt,
              dateModified: post.updatedAt,
              url: absoluteUrl(`/blog/${post.slug}`),
            }}
          />
        </article>
      </div>
    </BlogDetailPageClient>
  );
}

function RenderBlock({ block }: { block: any }) {
  switch (block.type) {
    case 'paragraph':
      return <p>{block.data.text}</p>;
    case 'heading':
      const HeadingTag = `h${block.data.level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
      return <HeadingTag>{block.data.text}</HeadingTag>;
    case 'image':
      return (
        <figure>
          <img src={block.data.url} alt={block.data.alt || ''} />
          {block.data.caption && <figcaption>{block.data.caption}</figcaption>}
        </figure>
      );
    default:
      return null;
  }
}

function getTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    PLATFORM: 'News',
    CAMPAIGN_UPDATE: 'Update campaign',
    ANNOUNCEMENT: 'Notifications',
    STORY: 'Story',
    IMPACT_REPORT: 'Impact report',
  };
  return labels[type] || type;
}
