"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useSession } from "next-auth/react";

export function ChatNotificationBadge() {
  const { data: session } = useSession();
  const [unreadCount, setUnreadCount] = useState(0);

  // Keeps the last network failure out of the console so a flaky connection
  // does not spam an error every poll; a successful poll resets it.
  const failureLogged = useRef(false);

  const loadUnreadCount = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch("/api/chat/unread-count", { signal });
      if (!response.ok) return;
      const data = await response.json();
      failureLogged.current = false;
      setUnreadCount(typeof data?.unreadCount === "number" ? data.unreadCount : 0);
    } catch (error) {
      if (signal?.aborted) return;
      if (!failureLogged.current) {
        failureLogged.current = true;
        console.warn("Chat unread count is unavailable right now:", error);
      }
    }
  }, []);

  useEffect(() => {
    if (!session?.user) return;

    const controller = new AbortController();
    const tick = () => {
      if (document.visibilityState === "hidden") return;
      loadUnreadCount(controller.signal);
    };

    tick();

    // Poll every 30 seconds
    const interval = setInterval(tick, 30000);

    // Refresh immediately when the chat page marks messages as read
    const onChatRead = () => loadUnreadCount(controller.signal);
    window.addEventListener("chat:read", onChatRead);

    return () => {
      controller.abort();
      clearInterval(interval);
      window.removeEventListener("chat:read", onChatRead);
    };
  }, [session, loadUnreadCount]);

  if (unreadCount === 0) return null;

  const displayCount = unreadCount > 99 ? "99+" : unreadCount.toString();

  return (
    <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-medium text-white">
      {displayCount}
    </span>
  );
}
