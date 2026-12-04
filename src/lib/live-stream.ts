export type LivePlatform = 'youtube' | 'twitch' | 'facebook' | 'vimeo' | 'tiktok' | 'custom';

export interface LiveStreamInfo {
  provider: LivePlatform;
  providerLabel: string;
  canEmbed: boolean;
  embedUrl: string | null;
  externalUrl: string;
  channelOrId?: string;
  notice?: string;
}

const YOUTUBE_REGEX = /(?:youtube\.com\/(?:watch\?v=|live\/|embed\/|v\/)|youtu\.be\/)([^"&?/\s]{11})/i;
const TWITCH_CHANNEL_REGEX = /(?:twitch\.tv\/)([a-zA-Z0-9_]{3,25})/i;
const FACEBOOK_REGEX = /(?:facebook\.com\/(?:[a-zA-Z0-9.]+\/videos\/|video\.php\?v=|watch\/\?v=)|fb\.watch\/)([0-9a-zA-Z_-]+)/i;
const VIMEO_REGEX = /(?:vimeo\.com\/(?:event\/|video\/)?)([0-9]+)/i;
const TIKTOK_LIVE_REGEX = /tiktok\.com\/@([a-zA-Z0-9._]+)\/live/i;
const TIKTOK_GENERAL_REGEX = /tiktok\.com\/@([a-zA-Z0-9._]+)/i;

/**
 * Extract and parse a third-party livestream URL.
 * Detect the platform, build a safe embed URL, and return a support notice.
 */
export function parseLiveStreamUrl(url?: string | null, parentHost?: string): LiveStreamInfo | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  // 1. YouTube Live / Watch
  const ytMatch = trimmed.match(YOUTUBE_REGEX);
  if (ytMatch && ytMatch[1]) {
    const videoId = ytMatch[1];
    return {
      provider: 'youtube',
      providerLabel: 'YouTube Live',
      canEmbed: true,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`,
      externalUrl: `https://www.youtube.com/watch?v=${videoId}`,
      channelOrId: videoId,
    };
  }

  // 2. Twitch Stream
  const twitchMatch = trimmed.match(TWITCH_CHANNEL_REGEX);
  if (twitchMatch && twitchMatch[1]) {
    const channel = twitchMatch[1].toLowerCase();
    // Twitch embed requires a parent parameter that matches the site hostname
    const host = parentHost || (typeof window !== 'undefined' ? window.location.hostname : 'localhost');
    return {
      provider: 'twitch',
      providerLabel: 'Twitch',
      canEmbed: true,
      embedUrl: `https://player.twitch.tv/?channel=${channel}&parent=${host}&muted=false`,
      externalUrl: `https://www.twitch.tv/${channel}`,
      channelOrId: channel,
    };
  }

  // 3. Facebook Live / Video
  if (trimmed.includes('facebook.com') || trimmed.includes('fb.watch')) {
    const encoded = encodeURIComponent(trimmed);
    return {
      provider: 'facebook',
      providerLabel: 'Facebook Live',
      canEmbed: true,
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encoded}&show_text=false&autoplay=true`,
      externalUrl: trimmed,
    };
  }

  // 4. Vimeo Live
  const vimeoMatch = trimmed.match(VIMEO_REGEX);
  if (vimeoMatch && vimeoMatch[1]) {
    const id = vimeoMatch[1];
    return {
      provider: 'vimeo',
      providerLabel: 'Vimeo Live',
      canEmbed: true,
      embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1`,
      externalUrl: trimmed,
      channelOrId: id,
    };
  }

  // 5. TikTok Live (TikTok does not allow embeds for third parties)
  const tiktokMatch = trimmed.match(TIKTOK_LIVE_REGEX) || trimmed.match(TIKTOK_GENERAL_REGEX);
  if (tiktokMatch && (trimmed.includes('tiktok.com') || trimmed.includes('/live'))) {
    const username = tiktokMatch[1] || '';
    const cleanUrl = username ? `https://www.tiktok.com/@${username}/live` : trimmed;
    return {
      provider: 'tiktok',
      providerLabel: 'TikTok Live',
      canEmbed: false,
      embedUrl: null,
      externalUrl: cleanUrl,
      channelOrId: username,
      notice: 'TikTok does not currently allow embedding Live streams on outside websites. You can watch it in the TikTok app, then come back here to support the campaign or check out a reward.',
    };
  }

  // 6. Generic Video / HLS
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return {
      provider: 'custom',
      providerLabel: 'Broadcast link',
      canEmbed: false,
      embedUrl: null,
      externalUrl: trimmed,
      notice: 'A live link from an outside source.',
    };
  }

  return null;
}

export function isValidLiveStreamUrl(url?: string | null): boolean {
  return parseLiveStreamUrl(url) !== null;
}

export type LiveLinkStatus = "live" | "scheduled" | "ended" | "video" | "unknown";

export interface LiveLinkPreview {
  provider: LivePlatform;
  providerLabel: string;
  canEmbed: boolean;
  externalUrl: string;
  embedUrl: string | null;
  title: string | null;
  author: string | null;
  thumbnailUrl: string | null;
  status: LiveLinkStatus;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  notice?: string | null;
}

export interface YoutubeLiveMeta {
  isLiveNow: boolean;
  isUpcoming: boolean;
  isLiveContent: boolean;
  scheduledStart: string | null;
  scheduledEnd: string | null;
}

function firstMatch(source: string, pattern: RegExp): string | null {
  return source.match(pattern)?.[1] ?? null;
}

/** Read live/schedule fields out of a YouTube watch-page payload. */
export function extractYoutubeLiveMeta(html: string): YoutubeLiveMeta {
  const block = html.match(/"liveBroadcastDetails":\{([^{}]*)\}/)?.[1] ?? "";
  const timed = block || html;
  const iso = firstMatch(timed, /"startTimestamp":"(20[^"]+)"/)
    ?? firstMatch(html, /"startTimestamp":"(20[^"]+)"/);
  const unix = firstMatch(html, /"scheduledStartTime":"(\d{9,12})"/);
  let scheduledStart = iso;
  if (!scheduledStart && unix) {
    const seconds = Number(unix);
    scheduledStart = Number.isFinite(seconds) ? new Date(seconds * 1000).toISOString() : null;
  }
  return {
    isLiveNow: /"isLiveNow":true/.test(timed) || /"isLiveNow":true/.test(html),
    isUpcoming: /"isUpcoming":true/.test(html),
    isLiveContent: /"isLiveContent":true/.test(html),
    scheduledStart,
    scheduledEnd: firstMatch(timed, /"endTimestamp":"(20[^"]+)"/)
      ?? firstMatch(html, /"endTimestamp":"(20[^"]+)"/),
  };
}

export function classifyYoutubeLive(meta: YoutubeLiveMeta, now = new Date()): LiveLinkStatus {
  if (meta.isLiveNow) return "live";
  const start = meta.scheduledStart ? new Date(meta.scheduledStart) : null;
  const startMs = start && !Number.isNaN(start.getTime()) ? start.getTime() : null;
  const end = meta.scheduledEnd ? new Date(meta.scheduledEnd) : null;
  const endMs = end && !Number.isNaN(end.getTime()) ? end.getTime() : null;
  if (startMs !== null && startMs > now.getTime()) return "scheduled";
  if (meta.isUpcoming && (startMs === null || startMs > now.getTime())) return "scheduled";
  if (endMs !== null && endMs < now.getTime() && (meta.isLiveContent || startMs !== null)) return "ended";
  if (meta.isLiveContent && startMs !== null && startMs <= now.getTime()) return "ended";
  if (!meta.isLiveContent && !meta.isUpcoming && !meta.scheduledStart) return "video";
  return "unknown";
}

export function formatLiveSchedule(iso: string, now = new Date()): { absolute: string; relative: string } | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const absolute = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  const diff = date.getTime() - now.getTime();
  const abs = Math.abs(diff);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  let relative: string;
  if (diff > minute) {
    if (abs < hour) relative = `${Math.max(1, Math.round(abs / minute))} min left`;
    else if (abs < day) {
      const hours = Math.floor(abs / hour);
      const minutes = Math.round((abs % hour) / minute);
      relative = minutes > 0 ? `${hours} hr ${minutes} min left` : `${hours} hr left`;
    } else {
      relative = `${Math.floor(abs / day)} days left`;
    }
  } else if (diff > -minute) {
    relative = "Starting soon";
  } else {
    relative = "It is time";
  }
  return { absolute, relative };
}
