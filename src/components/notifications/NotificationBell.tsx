"use client";

import Link from 'next/link';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  payload?: { href?: string };
  isRead: boolean;
  createdAt: string;
}

function relativeTime(value: string) {
  const diff = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} minutes ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hours ago`;
  return `${Math.floor(hours / 24)} days ago`;
}

export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const pendingRef = useRef<NotificationItem[]>([]);

  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/notifications?limit=30', { cache: 'no-store' });
      if (!response.ok) return;
      const data = await response.json();
      const server: NotificationItem[] = data.notifications || [];
      const now = Date.now();
      pendingRef.current = pendingRef.current.filter((item) => {
        if (now - new Date(item.createdAt).getTime() > 8000) return false;
        return !server.some((row) => row.title === item.title && row.message === item.message);
      });
      setNotifications([...pendingRef.current, ...server]);
      setUnreadCount((data.unreadCount || 0) + pendingRef.current.length);
    } catch {
      // Notification UI should never block the rest of the navbar.
    }
  }, []);

  useEffect(() => {
    load();
    const interval = window.setInterval(() => {
      if (!document.hidden) load();
    }, 5000);
    const refresh = () => load();
    const local = (event: Event) => {
      const detail = (event as CustomEvent<{ title?: string; message?: string }>).detail;
      if (!detail?.title) return;
      const item: NotificationItem = {
        id: `local-${Date.now()}`,
        type: "PAYMENT_SUCCESS",
        title: detail.title || "Pledge successful",
        message: detail.message || "Your pledge went through.",
        isRead: false,
        createdAt: new Date().toISOString(),
      };
      pendingRef.current = [item, ...pendingRef.current].slice(0, 3);
      setNotifications((current) => [item, ...current.filter((row) => row.id !== item.id)]);
      setUnreadCount((count) => count + 1);
      setOpen(true);
    };
    window.addEventListener("tute-notifications-refresh", refresh);
    window.addEventListener("tute-notification", local);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("tute-notifications-refresh", refresh);
      window.removeEventListener("tute-notification", local);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const markRead = async (notification: NotificationItem) => {
    if (!notification.isRead) {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: notification.id }),
      });
      setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, isRead: true } : item));
      setUnreadCount((count) => Math.max(0, count - 1));
    }
    const href = notification.payload?.href;
    if (href) {
      setOpen(false);
      router.push(href);
    }
  };

  const markAllRead = async () => {
    if (unreadCount === 0) return;
    setLoading(true);
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ all: true }),
    });
    setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);
    setLoading(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative rounded-xl p-2 text-gray-600 transition hover:bg-gray-50 hover:text-pgreen"
        title="Notifications"
        aria-label="Open notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-red-500 px-1 text-center text-[0.625rem] font-bold leading-4 text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[min(360px,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
            <div>
              <h3 className="font-bold text-gray-900">Notifications</h3>
              <p className="text-xs text-gray-500">Updates just for you</p>
            </div>
            <button type="button" onClick={markAllRead} disabled={loading || unreadCount === 0} className="inline-flex items-center gap-1 text-xs font-semibold text-pgreen disabled:opacity-40">
              {loading ? <Loader2 size={13} className="animate-spin" /> : <CheckCheck size={13} />}
              Mark all read
            </button>
          </div>
          <div className="max-h-[420px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-gray-500">You have no new notifications.</div>
            ) : notifications.map((notification) => (
              <button key={notification.id} type="button" onClick={() => markRead(notification)} className={`w-full border-b border-gray-50 px-4 py-3 text-left transition hover:bg-emerald-50/50 ${notification.isRead ? 'bg-white' : 'bg-emerald-50/60'}`}>
                <div className="flex gap-3">
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${notification.isRead ? 'bg-gray-200' : 'bg-emerald-500'}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-gray-900">{notification.title}</span>
                    <span className="mt-0.5 block text-xs leading-5 text-gray-600">{notification.message}</span>
                    <span className="mt-1 block text-[0.6875rem] text-gray-400">{relativeTime(notification.createdAt)}</span>
                  </span>
                </div>
              </button>
            ))}
          </div>
          <Link href="/notifications" onClick={() => setOpen(false)} className="block border-t border-gray-100 px-4 py-3 text-center text-sm font-semibold text-pgreen hover:bg-gray-50">
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
