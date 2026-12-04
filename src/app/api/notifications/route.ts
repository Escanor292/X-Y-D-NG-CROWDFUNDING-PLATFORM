import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { notificationService } from '@/services/db/notification.service';

function unauthorized() {
  return NextResponse.json({ error: 'Please log in' }, { status: 401 });
}

function readPayload(value: unknown): { href?: string } | null {
  if (!value) return null;
  if (typeof value === 'string') {
    const text = value.trim();
    if (!text.startsWith('{')) return null;
    try {
      return readPayload(JSON.parse(text));
    } catch {
      return null;
    }
  }
  if (typeof value === 'object') {
    const href = (value as { href?: unknown }).href;
    return { href: typeof href === 'string' && href.startsWith('/') ? href : undefined };
  }
  return null;
}

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return unauthorized();

  const limitParam = Number(new URL(request.url).searchParams.get('limit') || 30);
  const limit = Math.min(Math.max(limitParam, 1), 50);

  const [rows, unreadCount] = await Promise.all([
    notificationService.getForUser(session.user.id, limit),
    notificationService.countUnread(session.user.id),
  ]);

  const notifications = rows.map((row) => ({
    ...row,
    payload: readPayload(row.payload),
  }));

  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return unauthorized();

  const body = await request.json().catch(() => ({}));
  if (body.all === true) {
    await notificationService.markAllAsRead(session.user.id);
  } else if (typeof body.id === 'string' && body.id) {
    await notificationService.markAsRead(body.id, session.user.id);
  } else {
    return NextResponse.json({ error: 'Missing id or all=true' }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
