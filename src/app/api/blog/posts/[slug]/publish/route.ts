import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { publishBlogPost } from '@/lib/blog/blog.service';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const params = await context.params;
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { slug } = params;
    const body = await request.json().catch(() => ({}));

    const post = await prisma.blog_posts.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const result = await publishBlogPost(post.id, session.user.id, body?.scheduledAt || null);

    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    console.error('[API] PATCH /api/blog/posts/[slug]/publish error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to publish post' },
      { status: error.message?.includes('permission') || error.message?.includes('KYC') ? 403 : 500 }
    );
  }
}
