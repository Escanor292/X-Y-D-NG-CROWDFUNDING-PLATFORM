// API: GET /api/blog/posts/[slug]/comments - Get comments
// API: POST /api/blog/posts/[slug]/comments - Create comment
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getPostComments, createComment } from '@/lib/blog/comment.service';
import { prisma } from '@/lib/prisma';
import { notificationService } from '@/services/db/notification.service';
import { loadMemberGate, memberHasBenefit } from '@/lib/membership-benefits';
import { requiredContentBenefit } from '@/lib/membership-benefit-catalog';

/** Bài MEMBERS thì bình luận cũng phải khoá theo đúng quyền của tier. */
async function canTouchPost(
  post: { id: string; authorId: string; visibility: string; publishedAt: Date | null },
  userId?: string | null,
) {
  if (post.visibility !== 'MEMBERS') return true;
  if (!userId) return false;
  if (userId === post.authorId) return true;
  const gate = (await loadMemberGate('blog_posts', post.id)) || 'BLOG';
  return memberHasBenefit(userId, post.authorId, requiredContentBenefit(gate, post.publishedAt));
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const session = await auth();
    const post = await prisma.blog_posts.findUnique({
      where: { slug },
      select: { id: true, authorId: true, visibility: true, publishedAt: true },
    });
    if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    if (!(await canTouchPost(post, session?.user?.id))) {
      return NextResponse.json({ error: 'This post is for members only' }, { status: 403 });
    }
    return NextResponse.json(await getPostComments(post.id));
  } catch (error: any) {
    console.error('[API] GET /api/blog/posts/[slug]/comments error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch comments' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    if (!body.content || body.content.trim().length === 0) {
      return NextResponse.json({ error: 'Comment content is required' }, { status: 400 });
    }
    if (body.content.length > 1000) {
      return NextResponse.json({ error: 'Comment is too long (max 1000 characters)' }, { status: 400 });
    }

    const post = await prisma.blog_posts.findUnique({
      where: { slug },
      select: { id: true, title: true, authorId: true, visibility: true, publishedAt: true },
    });
    if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    if (!(await canTouchPost(post, session.user.id))) {
      return NextResponse.json({ error: 'This post is for members only' }, { status: 403 });
    }

    const parentComment = body.parentId
      ? await prisma.blog_comments.findUnique({ where: { id: body.parentId }, select: { userId: true } })
      : null;

    const comment = await createComment(post.id, session.user.id, body.content.trim(), body.parentId);
    const recipientId = parentComment?.userId && parentComment.userId !== session.user.id
      ? parentComment.userId
      : post.authorId !== session.user.id
        ? post.authorId
        : null;

    if (recipientId) {
      const isReply = Boolean(parentComment?.userId && parentComment.userId !== session.user.id);
      notificationService.send({
        userId: recipientId,
        type: isReply ? 'COMMENT_REPLY' : 'COMMENT_RECEIVED',
        title: isReply ? 'New comment reply' : 'New comment on a post',
        message: `${session.user.name || 'Someone'} ${isReply ? 'replied to a comment' : 'commented'} on “${post.title}”.`,
        payload: { href: `/blog/${slug}`, commentId: comment.id },
      });
    }

    return NextResponse.json(comment, { status: 201 });
  } catch (error: any) {
    console.error('[API] POST /api/blog/posts/[slug]/comments error:', error);
    return NextResponse.json({ error: error.message || "Could not post comment" }, { status: 500 });
  }
}
