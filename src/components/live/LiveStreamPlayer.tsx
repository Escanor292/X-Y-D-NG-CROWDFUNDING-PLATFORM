"use client";

import { useEffect, useMemo, useState } from "react";
import { parseLiveStreamUrl, formatLiveSchedule, type LiveLinkPreview } from "@/lib/live-stream";
import { ExternalLink, Radio, Video, CalendarClock } from "lucide-react";

interface LiveStreamPlayerProps {
  url: string;
  title?: string;
  className?: string;
}

export default function LiveStreamPlayer({ url, title = "Livestream", className = "" }: LiveStreamPlayerProps) {
  const streamInfo = useMemo(() => {
    return parseLiveStreamUrl(url);
  }, [url]);
  const [preview, setPreview] = useState<LiveLinkPreview | null>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/live/preview?url=${encodeURIComponent(url)}`, { signal: controller.signal })
      .then(async (response) => (response.ok ? response.json() : null))
      .then((body) => {
        if (body && !body.error) setPreview(body as LiveLinkPreview);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [url]);

  useEffect(() => {
    if (preview?.status !== "scheduled") return;
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, [preview?.status]);

  if (!streamInfo && !preview) {
    return (
      <div className={`aspect-video w-full rounded-2xl bg-gray-900 border border-gray-800 flex flex-col items-center justify-center p-6 text-center text-gray-400 ${className}`}>
        <Video className="w-12 h-12 mb-3 text-gray-600" />
        <p className="font-semibold text-gray-300">Invalid stream link</p>
        <p className="text-xs text-gray-500 mt-1 max-w-sm">Please check your YouTube, Twitch, Facebook, or TikTok link again.</p>
      </div>
    );
  }

  const providerLabel = preview?.providerLabel || streamInfo?.providerLabel || "Live";
  const externalUrl = preview?.externalUrl || streamInfo?.externalUrl || url;
  const embedUrl = preview?.embedUrl || streamInfo?.embedUrl || null;
  const canEmbed = Boolean(embedUrl) && Boolean(preview?.canEmbed || streamInfo?.canEmbed);
  const status = preview?.status ?? "unknown";
  const schedule = preview?.scheduledStart ? formatLiveSchedule(preview.scheduledStart, now) : null;
  const notice = preview?.notice || streamInfo?.notice;
  const badge = status === "scheduled"
    ? { label: "Schedule", className: "bg-amber-500 text-black", pulse: false }
    : status === "ended"
      ? { label: "Aired", className: "bg-gray-600 text-white", pulse: false }
      : status === "video"
        ? { label: "Video", className: "bg-gray-700 text-white", pulse: false }
        : { label: "Live", className: "bg-red-600/90 text-white", pulse: true };

  return (
    <div className={`w-full overflow-hidden rounded-2xl border border-gray-200 bg-gray-950 shadow-xl flex flex-col ${className}`}>
      <div className="flex items-center justify-between px-4 py-2.5 bg-gray-900/90 backdrop-blur border-b border-gray-800 text-white text-xs">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-black text-[0.625rem] uppercase tracking-wider shadow-sm ${badge.className} ${badge.pulse ? "animate-pulse" : ""}`}>
            {status === "scheduled" ? <CalendarClock className="w-3 h-3" /> : <Radio className="w-3 h-3" />}
            {badge.label}
          </span>
          <span className="font-semibold text-gray-300 hidden sm:inline">{providerLabel}</span>
        </div>

        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 hover:text-white text-gray-300 font-medium transition-colors border border-gray-700/80"
          title={`Watch on ${providerLabel}`}
        >
          <span>Watch on {providerLabel.split(" ")[0]}</span>
          <ExternalLink className="w-3 h-3 text-gray-400" />
        </a>
      </div>

      {schedule && status === "scheduled" && (
        <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-950">
          <CalendarClock className="h-3.5 w-3.5 shrink-0" />
          <span>
            Airs at {schedule.absolute}
            <span className="text-amber-700"> · {schedule.relative}</span>
          </span>
        </div>
      )}

      <div className="relative aspect-video w-full bg-black">
        {canEmbed && embedUrl ? (
          <iframe
            src={embedUrl}
            title={preview?.title || title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-white bg-gradient-to-br from-gray-950 via-gray-900 to-black">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#fe2c55] to-[#25f4ee] p-[2px] shadow-2xl mb-4">
              <div className="w-full h-full bg-gray-950 rounded-xl flex items-center justify-center">
                <Radio className="w-7 h-7 text-[#25f4ee] animate-pulse" />
              </div>
            </div>

            <h3 className="text-base sm:text-lg font-bold text-white mb-2">
              Live session on {providerLabel}
            </h3>

            <p className="text-xs sm:text-sm text-gray-400 max-w-md mb-6 leading-relaxed">
              {notice ||
                "This platform cannot embed a live stream from outside the app. You can watch it in the original app, then come back here to support the campaign or check out a reward!"}
            </p>

            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#fe2c55] to-[#25f4ee] text-black font-bold text-xs sm:text-sm shadow-lg hover:opacity-95 hover:scale-105 transition-all"
            >
              <span>Open on {providerLabel}</span>
              <ExternalLink className="w-4 h-4 text-black" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
