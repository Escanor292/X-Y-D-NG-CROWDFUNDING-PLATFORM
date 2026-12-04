import { prisma } from '@/lib/prisma';
import { persistRichText } from '@/lib/editor/persist';
import { isKYCVerified } from '@/lib/kyc';
import { createAuditLog } from '@/lib/audit';
import {
  clearBlogRejection,
  getBlogReviewFields,
  isEditorialBlogType,
  isPubliclyVisibleBlog,
  saveBlogSchedule,
} from '@/lib/blog/blog-review';
import { notificationService } from '@/services/db/notification.service';
import {
  createBlogContent,
  getBlogContent,
  updateBlogContent,
  createVersion,
  calculateWordCount,
  calculateReadingTime,
} from '@/services/db/blog.service';
import { loadMemberGate, loadMemberGates, memberHasBenefit, saveMemberGate } from '@/lib/membership-benefits';
import { requiredContentBenefit, splitMemberVisibility } from '@/lib/membership-benefit-catalog';
import {
  CreateBlogPostRequest,
  UpdateBlogPostRequest,
  BlogPostListQuery,
  BlogPostResponse,
} from '@/types/blog.types';
import { generateUniqueSlug } from './blog.utils';
import { userHasPermission } from '@/lib/permissions';

export async function createBlogPost(currentUserId: string, data: CreateBlogPostRequest): Promise<BlogPostResponse> {
  const user = await prisma.users.findUnique({ where: { id: currentUserId }, select: { isAdmin: true, role: true, status: true } });
  if (!user?.isAdmin) {
    if (data.type === 'PLATFORM' || data.type === 'ANNOUNCEMENT') {
      throw new Error('Only administrators can create platform announcements');
    }
  }
  if (data.type === 'CAMPAIGN_UPDATE') {
    if (!data.campaignId) throw new Error('Campaign ID is required for campaign updates');
    const campaign = await prisma.campaigns.findUnique({ where: { id: data.campaignId }, select: { creatorId: true } });
    if (!campaign) throw new Error('Campaign not found');
    if (campaign.creatorId !== currentUserId && !user?.isAdmin) {
      throw new Error('You can only create updates for your own campaigns');
    }
  }
  const slug = await generateUniqueSlug(data.title);
  const parsedVisibility = splitMemberVisibility(data.visibility);
  const safeContent = typeof data.content === 'string' ? persistRichText(data.content) : data.content;
  const wordCount = calculateWordCount(safeContent, data.richContent);
  const readingTimeMinutes = calculateReadingTime(wordCount);
  let status = data.status || 'DRAFT';
  if (status === 'PUBLISHED' && !user?.isAdmin) {
    if (await userHasPermission(user, 'blog.publish_direct')) {
      status = 'PUBLISHED';
    } else if (data.type === 'CAMPAIGN_UPDATE' && (await isKYCVerified(currentUserId))) {
      status = 'PUBLISHED';
    } else {
      status = 'PENDING_REVIEW';
    }
  }
  const post = await prisma.blog_posts.create({
    data: {
      id: crypto.randomUUID(),
      authorId: currentUserId,
      campaignId: data.campaignId,
      projectId: data.projectId || undefined,
      title: data.title,
      slug,
      excerpt: data.excerpt,
      coverImage: data.coverImage,
      status: status as any,
      type: data.type as any,
      visibility: parsedVisibility.visibility as any,
      publishedAt: status === 'PUBLISHED' ? new Date() : null,
      wordCount,
      readingTimeMinutes,
      content: safeContent || undefined,
      blog_post_categories: data.categoryIds ? { create: data.categoryIds.map((categoryId) => ({ categoryId })) } : undefined,
      blog_post_tags: data.tags ? { create: await Promise.all(data.tags.map(async (tagName) => { const tag = await getOrCreateTag(tagName); return { tagId: tag.id }; })) } : undefined,
      updatedAt: new Date(),
    },
    include: {
      users: { select: { id: true, name: true, avatar: true } },
      campaigns: { select: { id: true, title: true, slug: true, projects: { select: { id: true, title: true, slug: true } } } },
      projects: { select: { id: true, title: true, slug: true } },
      blog_post_categories: { include: { blog_categories: true } },
      blog_post_tags: { include: { blog_tags: true } },
    },
  });
  try {
    await createBlogContent({ postId: post.id, format: data.richContent ? 'rich_json' : 'markdown', content: safeContent, richContent: data.richContent, wordCount, readingTimeMinutes });
  } catch (error) {
    console.error('[BLOG] Failed to save content:', error);
  }
  if (parsedVisibility.memberGate) await saveMemberGate('blog_posts', post.id, parsedVisibility.memberGate);
  else if (parsedVisibility.visibility !== 'MEMBERS') await saveMemberGate('blog_posts', post.id, null);
  if (status === 'PENDING_REVIEW') {
    await notifyAdminsOfBlogSubmission({
      postId: post.id,
      slug: post.slug,
      title: post.title,
      authorId: currentUserId,
    });
  }
  if (data.scheduledAt) {
    await saveBlogSchedule(post.id, data.scheduledAt);
  }
  return formatBlogPostResponse(post);
}

export async function getBlogPostList(query: BlogPostListQuery, currentUserId?: string): Promise<{ posts: BlogPostResponse[]; total: number; page: number; limit: number }> {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;
  const now = new Date();
  const where: any = {
    deletedAt: null,
    status: 'PUBLISHED',
    OR: [{ publishedAt: null }, { publishedAt: { lte: now } }],
  };
  if (query.type) where.type = query.type;
  if (query.campaignId) where.campaignId = query.campaignId;
  if (query.projectId !== undefined) {
    where.projectId = (query.projectId === 'null' || query.projectId === 'standalone') ? null : query.projectId;
  }
  if (query.authorId) where.authorId = query.authorId;
  if (query.featured) where.isFeatured = true;
  if (query.category) where.blog_post_categories = { some: { blog_categories: { slug: query.category } } };
  if (query.tag) where.blog_post_tags = { some: { blog_tags: { slug: query.tag } } };
  if (query.search) where.AND = [
    ...(where.AND || []),
    { OR: [{ title: { contains: query.search } }, { excerpt: { contains: query.search } }] },
  ];
  if (!currentUserId) where.visibility = 'PUBLIC';
  else {
    where.AND = [
      ...(where.AND || []),
      {
        OR: [
          { visibility: { not: 'MEMBERS' } },
          { authorId: currentUserId },
          {
            visibility: 'MEMBERS',
            users: {
              memberships_receiving: {
                some: {
                  supporterId: currentUserId,
                  OR: [
                    { status: 'ACTIVE', OR: [{ currentPeriodEnd: null }, { currentPeriodEnd: { gt: now } }] },
                    { status: 'GRACE', graceUntil: { gt: now } },
                  ],
                },
              },
            },
          },
        ],
      },
    ];
  }
  let orderBy: any = { publishedAt: 'desc' };
  if (query.sort === 'popular') orderBy = { likeCount: 'desc' };
  else if (query.sort === 'most_viewed') orderBy = { viewCount: 'desc' };
  const [posts, total] = await Promise.all([
    prisma.blog_posts.findMany({
      where, skip, take: limit, orderBy,
      include: {
        users: { select: { id: true, name: true, avatar: true } },
        campaigns: { select: { id: true, title: true, slug: true, projects: { select: { id: true, title: true, slug: true } } } },
        projects: { select: { id: true, title: true, slug: true } },
        blog_post_categories: { include: { blog_categories: true } },
        blog_post_tags: { include: { blog_tags: true } },
      },
    }),
    prisma.blog_posts.count({ where }),
  ]);
  // Đánh dấu bài MEMBERS mà tier của người xem thiếu đúng quyền cần thiết,
  // để thẻ bài viết hiện nhãn khoá thay vì mời bấm vào rồi mới báo lỗi.
  const lockedIds = new Set<string>();
  if (currentUserId) {
    const memberPosts = posts.filter((post) => post.visibility === 'MEMBERS');
    if (memberPosts.length) {
      const gates = await loadMemberGates('blog_posts', memberPosts.map((post) => post.id));
      for (const post of memberPosts) {
        const benefit = requiredContentBenefit(gates.get(post.id) || 'BLOG', post.publishedAt);
        if (!(await memberHasBenefit(currentUserId, post.authorId, benefit))) {
          lockedIds.add(post.id);
        }
      }
    }
  }
  return {
    posts: posts.map((post) => ({
      ...formatBlogPostResponse(post),
      lockedForViewer: lockedIds.has(post.id),
    })),
    total,
    page,
    limit,
  };
}

export async function getBlogPostBySlug(slug: string, currentUserId?: string): Promise<BlogPostResponse | null> {
  const post = await prisma.blog_posts.findUnique({
    where: { slug, deletedAt: null },
    include: {
      users: { select: { id: true, name: true, avatar: true } },
      campaigns: { select: { id: true, title: true, slug: true, projects: { select: { id: true, title: true, slug: true } } } },
      projects: { select: { id: true, title: true, slug: true } },
      blog_post_categories: { include: { blog_categories: true } },
      blog_post_tags: { include: { blog_tags: true } },
    },
  });
  if (!post) return null;
  const canRead = await canReadPost(post, currentUserId);
  if (!canRead) throw new Error('You do not have permission to read this post');
  const memberGate = post.visibility === 'MEMBERS' ? await loadMemberGate('blog_posts', post.id) : null;
  let content = null;
  try { content = await getBlogContent(post.id); } catch (error) {
    console.error('[BLOG] Failed to fetch blog content for post:', post.id, error);
  }
  if (!content?.content && !content?.richContent && post.content) {
    content = { content: post.content, richContent: null, tableOfContents: null } as any;
  }
  if (isPubliclyVisibleBlog(post.status, post.publishedAt)) {
    await prisma.blog_posts.update({ where: { id: post.id }, data: { viewCount: { increment: 1 } } });
  }
  let isLiked = false;
  let isBookmarked = false;
  if (currentUserId) {
    const [like, bookmark] = await Promise.all([
      prisma.blog_likes.findUnique({ where: { postId_userId: { postId: post.id, userId: currentUserId } } }),
      prisma.blog_bookmarks.findUnique({ where: { postId_userId: { postId: post.id, userId: currentUserId } } }),
    ]);
    isLiked = !!like;
    isBookmarked = !!bookmark;
  }
  const reviewFields = await getBlogReviewFields([post.id]);
  return {
    ...formatBlogPostResponse(post, reviewFields[post.id]),
    visibility: memberGate ? `MEMBERS:${memberGate}` : post.visibility,
    content: content?.content,
    richContent: content?.richContent,
    tableOfContents: content?.tableOfContents,
    isLiked,
    isBookmarked,
  };
}

export async function getMemberLockCard(slug: string) {
  const post = await prisma.blog_posts.findUnique({
    where: { slug, deletedAt: null },
    select: {
      id: true,
      title: true,
      excerpt: true,
      visibility: true,
      status: true,
      authorId: true,
      users: { select: { name: true, displayName: true } },
    },
  });
  if (!post || post.status !== "PUBLISHED" || post.visibility !== "MEMBERS") return null;
  const gate = (await loadMemberGate("blog_posts", post.id)) || "BLOG";
  return {
    title: post.title,
    excerpt: post.excerpt,
    authorId: post.authorId,
    authorName: post.users.displayName || post.users.name,
    gate,
  };
}

export async function updateBlogPost(postId: string, currentUserId: string, data: UpdateBlogPostRequest): Promise<BlogPostResponse> {
  const post = await prisma.blog_posts.findUnique({ where: { id: postId }, select: { authorId: true, title: true, excerpt: true } });
  if (!post) throw new Error('Post not found');
  const user = await prisma.users.findUnique({ where: { id: currentUserId }, select: { isAdmin: true } });
  if (post.authorId !== currentUserId && !user?.isAdmin) throw new Error('You can only edit your own posts');
  try {
    const oldContent = await getBlogContent(postId);
    if (oldContent) {
      await createVersion({ postId, authorId: currentUserId, titleSnapshot: post.title, excerptSnapshot: post.excerpt || undefined, contentSnapshot: oldContent.content, richContentSnapshot: oldContent.richContent, changeNote: 'Update' });
    }
  } catch (error) {
    console.error('[BLOG] Failed to create version, continuing update:', error);
  }
  let wordCount: number | undefined;
  let readingTimeMinutes: number | undefined;
  if (data.content !== undefined || data.richContent !== undefined) {
    const safeContent = data.content !== undefined ? persistRichText(data.content || '') : data.content;
    wordCount = calculateWordCount(safeContent, data.richContent);
    readingTimeMinutes = calculateReadingTime(wordCount);
    try {
      await updateBlogContent(postId, { content: safeContent, richContent: data.richContent, wordCount, readingTimeMinutes });
    } catch (error) {
      console.error('[BLOG] Failed to update blog content, keeping on SQL Server:', error);
      try { await prisma.blog_posts.update({ where: { id: postId }, data: { content: safeContent || null } }); } catch (dbError) {
        console.error('[BLOG] Failed to persist blog content:', dbError);
      }
    }
  }
  let slug: string | undefined;
  if (data.title && data.title !== post.title) slug = await generateUniqueSlug(data.title);
  const parsedVisibility = data.visibility !== undefined ? splitMemberVisibility(data.visibility) : null;
  const updatedPost = await prisma.blog_posts.update({
    where: { id: postId },
    data: {
      title: data.title, slug, projectId: data.projectId, excerpt: data.excerpt, coverImage: data.coverImage,
      type: data.type as any, visibility: parsedVisibility ? (parsedVisibility.visibility as any) : undefined, wordCount, readingTimeMinutes,
      blog_post_categories: data.categoryIds ? { deleteMany: {}, create: data.categoryIds.map((categoryId) => ({ categoryId })) } : undefined,
      blog_post_tags: data.tags ? { deleteMany: {}, create: await Promise.all(data.tags.map(async (tagName) => { const tag = await getOrCreateTag(tagName); return { tagId: tag.id }; })) } : undefined,
    },
    include: {
      users: { select: { id: true, name: true, avatar: true } },
      campaigns: { select: { id: true, title: true, slug: true, projects: { select: { id: true, title: true, slug: true } } } },
      projects: { select: { id: true, title: true, slug: true } },
      blog_post_categories: { include: { blog_categories: true } },
      blog_post_tags: { include: { blog_tags: true } },
    },
  });
  if (data.scheduledAt !== undefined) {
    await saveBlogSchedule(postId, data.scheduledAt);
  }
  if (parsedVisibility) await saveMemberGate('blog_posts', postId, parsedVisibility.memberGate);
  const formatted = formatBlogPostResponse(updatedPost);
  if (parsedVisibility?.memberGate) formatted.visibility = `MEMBERS:${parsedVisibility.memberGate}`;
  return formatted;
}

export async function deleteBlogPost(postId: string, currentUserId: string): Promise<void> {
  const post = await prisma.blog_posts.findUnique({ where: { id: postId }, select: { authorId: true } });
  if (!post) throw new Error('Post not found');
  const user = await prisma.users.findUnique({ where: { id: currentUserId }, select: { isAdmin: true } });
  if (post.authorId !== currentUserId && !user?.isAdmin) throw new Error('You can only delete your own posts');
  await prisma.blog_posts.update({ where: { id: postId }, data: { deletedAt: new Date() } });
}

export async function publishBlogPost(
  postId: string,
  currentUserId: string,
  scheduledAt?: string | Date | null
): Promise<{ status: string }> {
  const post = await prisma.blog_posts.findUnique({
    where: { id: postId },
    select: { authorId: true, status: true, type: true, title: true, slug: true },
  });
  if (!post) throw new Error('Post not found');
  const user = await prisma.users.findUnique({
    where: { id: currentUserId },
    select: { isAdmin: true, role: true, status: true },
  });
  const isAdmin = !!user?.isAdmin || user?.role === 'ADMIN';
  if (!isAdmin && post.authorId !== currentUserId) {
    throw new Error('You do not have permission to publish this post');
  }
  if (scheduledAt) {
    await saveBlogSchedule(postId, scheduledAt);
  }
  if (!isAdmin && isEditorialBlogType(post.type)) {
    if (await userHasPermission(user, 'blog.publish_direct')) {
      await prisma.blog_posts.update({
        where: { id: postId },
        data: { status: 'PUBLISHED', publishedAt: new Date() },
      });
      await clearBlogRejection(postId);
      return { status: 'PUBLISHED' };
    }
    await prisma.blog_posts.update({ where: { id: postId }, data: { status: 'PENDING_REVIEW' } });
    await clearBlogRejection(postId);
    await notifyAdminsOfBlogSubmission({
      postId,
      slug: post.slug,
      title: post.title,
      authorId: currentUserId,
    });
    return { status: 'PENDING_REVIEW' };
  }
  if (!isAdmin && post.type === 'CAMPAIGN_UPDATE') {
    const verified = await isKYCVerified(currentUserId);
    if (!verified) {
      throw new Error('Complete identity verification before publishing a campaign update');
    }
  }
  await prisma.blog_posts.update({
    where: { id: postId },
    data: { status: 'PUBLISHED', publishedAt: new Date() },
  });
  await clearBlogRejection(postId);
  return { status: 'PUBLISHED' };
}

export async function withdrawBlogPost(postId: string, currentUserId: string): Promise<void> {
  const post = await prisma.blog_posts.findUnique({
    where: { id: postId },
    select: { authorId: true, status: true },
  });
  if (!post) throw new Error('Post not found');
  if (post.authorId !== currentUserId) {
    throw new Error('You can only withdraw your own posts');
  }
  if (post.status !== 'PENDING_REVIEW') {
    throw new Error('You can only withdraw a post that is pending review');
  }
  await prisma.blog_posts.update({ where: { id: postId }, data: { status: 'DRAFT' } });
}

export async function archiveBlogPost(postId: string, currentUserId: string): Promise<void> {
  const post = await prisma.blog_posts.findUnique({ where: { id: postId }, select: { authorId: true } });
  if (!post) throw new Error('Post not found');
  const user = await prisma.users.findUnique({ where: { id: currentUserId }, select: { isAdmin: true } });
  if (post.authorId !== currentUserId && !user?.isAdmin) throw new Error('You can only archive your own posts');
  await prisma.blog_posts.update({ where: { id: postId }, data: { status: 'ARCHIVED' } });
}

export async function toggleLike(postId: string, userId: string): Promise<{ liked: boolean }> {
  const existing = await prisma.blog_likes.findUnique({ where: { postId_userId: { postId, userId } } });
  if (existing) {
    await prisma.$transaction([prisma.blog_likes.delete({ where: { id: existing.id } }), prisma.blog_posts.update({ where: { id: postId }, data: { likeCount: { decrement: 1 } } })]);
    return { liked: false };
  }
  await prisma.$transaction([prisma.blog_likes.create({ data: { id: crypto.randomUUID(), postId, userId } }), prisma.blog_posts.update({ where: { id: postId }, data: { likeCount: { increment: 1 } } })]);
  return { liked: true };
}

export async function toggleBookmark(postId: string, userId: string): Promise<{ bookmarked: boolean }> {
  const existing = await prisma.blog_bookmarks.findUnique({ where: { postId_userId: { postId, userId } } });
  if (existing) {
    await prisma.$transaction([prisma.blog_bookmarks.delete({ where: { id: existing.id } }), prisma.blog_posts.update({ where: { id: postId }, data: { bookmarkCount: { decrement: 1 } } })]);
    return { bookmarked: false };
  }
  await prisma.$transaction([prisma.blog_bookmarks.create({ data: { id: crypto.randomUUID(), postId, userId } }), prisma.blog_posts.update({ where: { id: postId }, data: { bookmarkCount: { increment: 1 } } })]);
  return { bookmarked: true };
}

export async function notifyAdminsOfBlogSubmission(params: {
  postId: string;
  slug: string;
  title: string;
  authorId: string;
}): Promise<void> {
  try {
    const admins = await prisma.users.findMany({
      where: {
        OR: [{ isAdmin: true }, { role: 'ADMIN' }],
        NOT: { id: params.authorId },
      },
      select: { id: true },
    });
    notificationService.sendBulk(
      admins.map((admin) => admin.id),
      {
        type: 'BLOG_SUBMITTED',
        title: 'Post awaiting review',
        message: `“${params.title}” was just sent to the editorial queue.`,
        payload: { href: `/dashboard/admin/blog/${params.postId}` },
      }
    );
    await createAuditLog({
      userId: params.authorId,
      action: 'UPDATE',
      entityType: 'blog_posts',
      entityId: params.postId,
      newValue: { status: 'PENDING_REVIEW', slug: params.slug },
      reason: 'Submit post for review',
    });
  } catch (error) {
    console.error('[BLOG] notifyAdminsOfBlogSubmission failed:', error);
  }
}

async function canReadPost(post: any, currentUserId?: string): Promise<boolean> {
  const user = currentUserId
    ? await prisma.users.findUnique({ where: { id: currentUserId }, select: { isAdmin: true, role: true } })
    : null;
  const isStaff = !!user?.isAdmin || user?.role === 'ADMIN';
  const isAuthor = !!currentUserId && post.authorId === currentUserId;
  if (!isPubliclyVisibleBlog(post.status, post.publishedAt)) {
    if (isAuthor || isStaff) return true;
    if (currentUserId && post.status === 'PUBLISHED' && post.visibility === 'MEMBERS') {
      const gate = (await loadMemberGate('blog_posts', post.id)) || 'BLOG';
      if (gate === 'EARLY') return memberHasBenefit(currentUserId, post.authorId, 'EARLY');
    }
    return false;
  }
  if (post.visibility === 'PUBLIC') return true;
  if (post.visibility === 'PRIVATE' || post.visibility === 'OWNER_ONLY') return isAuthor || !!user?.isAdmin;
  if (post.visibility === 'BACKERS_ONLY') {
    if (isAuthor || !!user?.isAdmin) return true;
    if (!currentUserId || !post.campaignId) return false;
    const pledge = await prisma.pledges.findFirst({ where: { campaignId: post.campaignId, userId: currentUserId, status: 'SUCCESS' } });
    return !!pledge;
  }
  if (post.visibility === 'MEMBERS') {
    if (isAuthor || isStaff) return true;
    if (!currentUserId) return false;
    const gate = (await loadMemberGate('blog_posts', post.id)) || 'BLOG';
    return memberHasBenefit(currentUserId, post.authorId, requiredContentBenefit(gate, post.publishedAt));
  }
  return true;
}

async function getOrCreateTag(name: string) {
  const slug = name.toLowerCase().replace(/\s+/g, '-');
  let tag = await prisma.blog_tags.findUnique({ where: { slug } });
  if (!tag) tag = await prisma.blog_tags.create({ data: { id: crypto.randomUUID(), name, slug } });
  return tag;
}

function formatBlogPostResponse(post: any, review?: {
  rejectionReason?: string | null;
  reviewedAt?: Date | null;
  reviewedBy?: string | null;
  reviewerNote?: string | null;
  scheduledAt?: Date | null;
}): BlogPostResponse {
  const campaign = post.campaign || post.campaigns;
  const project = post.project || post.projects || campaign?.projects;
  return {
    id: post.id, authorId: post.authorId, campaignId: post.campaignId, projectId: post.projectId || project?.id,
    title: post.title, slug: post.slug, excerpt: post.excerpt, coverImage: post.coverImage,
    status: post.status, type: post.type, visibility: post.visibility, publishedAt: post.publishedAt,
    createdAt: post.createdAt, updatedAt: post.updatedAt, viewCount: post.viewCount, likeCount: post.likeCount,
    commentCount: post.commentCount, bookmarkCount: post.bookmarkCount, isFeatured: post.isFeatured,
    wordCount: post.wordCount, readingTimeMinutes: post.readingTimeMinutes,
    rejectionReason: review?.rejectionReason ?? post.rejectionReason ?? null,
    reviewedAt: review?.reviewedAt ?? post.reviewedAt ?? null,
    scheduledAt: review?.scheduledAt ?? post.scheduledAt ?? null,
    author: post.author || post.users,
    campaign: campaign ? { id: campaign.id, title: campaign.title, slug: campaign.slug, project: campaign.projects || campaign.project || null } : undefined,
    project: project ? { id: project.id, title: project.title, slug: project.slug } : undefined,
    categories: post.categories?.map((pc: any) => pc.category) || post.blog_post_categories?.map((pc: any) => pc.blog_categories),
    tags: post.tags?.map((pt: any) => pt.tag) || post.blog_post_tags?.map((pt: any) => pt.blog_tags),
  };
}
