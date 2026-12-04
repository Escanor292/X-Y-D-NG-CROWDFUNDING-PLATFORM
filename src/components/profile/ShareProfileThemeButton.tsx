"use client";

import { useState } from "react";
import { Link2, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function ShareProfileThemeButton({ defaultTitle, className }: { defaultTitle: string; className?: string }) {
  const [busy, setBusy] = useState(false);

  const share = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/profile/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: defaultTitle || "My interface",
          visibility: "PRIVATE",
          fromPublished: true,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Could not create link");
      const url = `${window.location.origin}/t/${body.template.slug}`;
      await navigator.clipboard.writeText(url);
      toast.success("Theme share link copied");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      disabled={busy}
      className={`px-3 py-2 bg-gray-100 text-gray-900 rounded-xl text-xs sm:text-sm font-bold hover:bg-gray-200 transition flex items-center gap-2 disabled:opacity-60 sm:px-4 ${className || ""}`}
    >
      {busy ? <Loader2 size={16} className="animate-spin" /> : <Link2 size={16} />}
      Share theme
    </button>
  );
}
