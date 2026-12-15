"use client";

import { useEffect, useState } from "react";
import { CalendarClock, Radio } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatLiveSchedule, type LiveLinkPreview } from "@/lib/live-stream";

const STATUS_LABEL: Record<LiveLinkPreview["status"], string> = {
  live: "Live streaming",
  scheduled: "Scheduled",
  ended: "Live has ended",
  video: "Regular video, not live",
  unknown: "Link received",
};

export default function LiveLinkField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [preview, setPreview] = useState<LiveLinkPreview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const trimmed = value.trim();
    if (!trimmed) {
      setPreview(null);
      setError("");
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/live/preview?url=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          setPreview(null);
          setError(body.error || "Could not read link");
          return;
        }
        setPreview(body as LiveLinkPreview);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setPreview(null);
        setError("Could not read link");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 500);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [value]);

  useEffect(() => {
    if (preview?.status !== "scheduled") return;
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, [preview?.status]);

  const schedule = preview?.scheduledStart ? formatLiveSchedule(preview.scheduledStart, now) : null;

  return (
    <div className="space-y-3 pt-2">
      <div className="flex items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm font-bold text-gray-900">
          <Radio className="h-4 w-4 text-red-500" />
          <span>Livestream / video link (Optional)</span>
        </label>
        <span className="text-[0.6875rem] font-medium text-gray-400">YouTube, Twitch, Facebook, TikTok</span>
      </div>
      <Input
        type="url"
        placeholder="https://youtube.com/live/... or a scheduled channel /live link"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-xl border-gray-200 bg-slate-50 py-5 text-sm"
      />
      {loading && <p className="text-xs text-gray-500">Reading link...</p>}
      {error && <p className="text-xs font-medium text-amber-600">{error}</p>}
      {preview && (
        <div className="flex gap-3 rounded-xl border border-gray-200 bg-white p-3">
          {preview.thumbnailUrl && (
            <img
              src={preview.thumbnailUrl}
              alt=""
              className="h-16 w-28 shrink-0 rounded-lg object-cover bg-gray-100"
            />
          )}
          <div className="min-w-0 space-y-1">
            <div className="text-xs font-semibold text-gray-500">{preview.providerLabel}</div>
            <div className="truncate text-sm font-bold text-gray-900">
              {preview.title || STATUS_LABEL[preview.status]}
            </div>
            {preview.author && <div className="truncate text-xs text-gray-500">{preview.author}</div>}
            <div className={`text-xs font-semibold ${preview.status === "scheduled" ? "text-amber-700" : "text-emerald-700"}`}>
              {STATUS_LABEL[preview.status]}
            </div>
            {schedule && (
              <div className="flex items-start gap-1.5 text-xs text-gray-700">
                <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  {schedule.absolute}
                  <span className="text-gray-500"> · {schedule.relative}</span>
                </span>
              </div>
            )}
            {preview.notice && <p className="text-xs text-sky-700">{preview.notice}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
