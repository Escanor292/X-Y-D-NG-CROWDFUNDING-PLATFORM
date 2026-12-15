"use client";

import { useEffect, useState } from "react";

function strip(input?: string | null): string {
  const raw = String(input || "").trim();
  if (!raw) return "";
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.type === "doc" && Array.isArray(parsed.content)) {
      const texts: string[] = [];
      const walk = (node: any) => {
        if (!node) return;
        if (typeof node.text === "string") texts.push(node.text);
        if (Array.isArray(node.content)) node.content.forEach(walk);
      };
      parsed.content.forEach(walk);
      return texts.join(" ").replace(/\s+/g, " ").trim();
    }
  } catch {
    // HTML or plain text
  }
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export function SharePreview({
  title,
  description,
  image,
  path,
}: {
  title?: string | null;
  description?: string | null;
  image?: string | null;
  path: string;
}) {
  const [host, setHost] = useState("tute.fund");

  useEffect(() => {
    const fromEnv = process.env.NEXT_PUBLIC_APP_URL || "";
    try {
      setHost(fromEnv ? new URL(fromEnv).host : window.location.host);
    } catch {
      setHost(window.location.host);
    }
  }, []);

  const safeTitle = clip((title || "").trim() || "No title yet", 60);
  const safeDescription = clip(strip(description) || "No description yet. The system will take this from the summary or the body.", 160);
  const crumbs = path.replace(/^\//, "").split("/").filter(Boolean);
  const imageUrl = (image || "").trim();

  return (
    <section className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-dblue">Preview on Google and social</h3>
        <span className="rounded-full bg-white px-2.5 py-1 text-[0.6875rem] font-semibold text-gray-500">Auto-generated</span>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-gray-700">Google</p>
            <span className="text-[0.6875rem] text-gray-400">Search results</span>
          </div>
          <p className="truncate text-xs text-emerald-700">
            {host}
            {crumbs.map((part) => (
              <span key={part}> › {part}</span>
            ))}
          </p>
          <p className="mt-1 truncate text-lg leading-snug text-[#1a0dab]">{safeTitle}</p>
          <p className="mt-1 line-clamp-2 text-sm leading-snug text-gray-600">{safeDescription}</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-gray-700">Facebook / Zalo</p>
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-blue-700">Open Graph</span>
          </div>
          <div className="overflow-hidden rounded-lg border border-gray-200">
            <div className="flex aspect-[1.91/1] items-center justify-center bg-slate-100">
              {imageUrl ? (
                <img src={imageUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="px-4 text-center text-sm font-semibold text-slate-400">No profile photo yet</span>
              )}
            </div>
            <div className="bg-gray-50 px-3 py-2.5">
              <p className="text-[0.6875rem] uppercase tracking-wide text-gray-500">{host}</p>
              <p className="truncate text-sm font-semibold text-gray-900">{safeTitle}</p>
              <p className="line-clamp-2 text-xs text-gray-500">{safeDescription}</p>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-xs text-gray-500">
        This frame is preview only. Google and social networks use the title, description, and image you are entering. Nothing else to fill in.
      </p>
    </section>
  );
}
