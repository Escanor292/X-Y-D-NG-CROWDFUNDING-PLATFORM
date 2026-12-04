"use client";

import { useEffect, useState } from "react";
import PlatformHelpAssistant from "@/components/public/PlatformHelpAssistant";
import QuickPageAssistant from "@/components/public/QuickPageAssistant";

export default function PlatformAssistantGate() {
  const [flags, setFlags] = useState({ platform: true, quick: true });
  const [avatars, setAvatars] = useState({ platform: "", quick: "" });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/public/assistant-status", { cache: "no-store" });
        const payload = await response.json();
        if (cancelled) return;
        if (payload && payload.enabled === false && payload.platform === undefined && payload.quick === undefined) {
          setFlags({ platform: false, quick: false });
          return;
        }
        setFlags({
          platform: payload?.platform !== false,
          quick: payload?.quick !== false,
        });
        setAvatars({
          platform: typeof payload?.avatar?.platform === "string" ? payload.avatar.platform : "",
          quick: typeof payload?.avatar?.quick === "string" ? payload.avatar.quick : "",
        });
      } catch {
        if (!cancelled) setFlags({ platform: true, quick: true });
      }
    }

    void load();
    const timer = window.setInterval(() => void load(), 20_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <>
      {flags.quick ? <QuickPageAssistant avatar={avatars.quick} /> : null}
      {flags.platform ? <PlatformHelpAssistant avatar={avatars.platform} /> : null}
    </>
  );
}
