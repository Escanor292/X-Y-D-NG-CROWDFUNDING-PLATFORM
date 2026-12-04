"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/i18n";

export function SystemBanner({ message, href }: { message: string; href?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const key = `system-banner:${message}`;
    setOpen(window.sessionStorage.getItem(key) !== "1");
  }, [message]);

  if (!open || !message) return null;

  const close = () => {
    window.sessionStorage.setItem(`system-banner:${message}`, "1");
    setOpen(false);
  };
  const text = <span className="min-w-0 flex-1 text-sm font-semibold leading-snug">{message}</span>;

  return (
    <div
      className="system-banner text-foreground"
      style={{
        background: "color-mix(in srgb, var(--app-flat, #2563eb) 14%, transparent)",
        borderBottom: "1px solid color-mix(in srgb, var(--app-flat, #2563eb) 35%, transparent)",
      }}
    >
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5">
        {href ? (
          href.startsWith("/") ? (
            <Link href={href} className="min-w-0 flex-1 hover:underline">{text}</Link>
          ) : (
            <a href={href} className="min-w-0 flex-1 hover:underline" target="_blank" rel="noreferrer">{text}</a>
          )
        ) : text}
        <button type="button" onClick={close} className="shrink-0 rounded-full px-2 py-1 text-xs font-bold opacity-70 hover:opacity-100" aria-label={t("banner.closeLabel")}>
          {t("banner.close")}
        </button>
      </div>
    </div>
  );
}
