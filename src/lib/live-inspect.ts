import {
  classifyYoutubeLive,
  extractYoutubeLiveMeta,
  parseLiveStreamUrl,
  type LiveLinkPreview,
} from "@/lib/live-stream";

const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

function isYoutubeHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtu.be" || host.endsWith(".youtu.be");
}

function videoIdFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!isYoutubeHost(parsed.hostname)) return null;
    const queryId = parsed.searchParams.get("v");
    if (queryId && /^[a-zA-Z0-9_-]{11}$/.test(queryId)) return queryId;
    const liveId = parsed.pathname.match(/\/(?:live|embed|v|shorts)\/([a-zA-Z0-9_-]{11})/)?.[1];
    if (liveId) return liveId;
    if (parsed.hostname.endsWith("youtu.be")) {
      const shortId = parsed.pathname.replace(/^\//, "").slice(0, 11);
      if (/^[a-zA-Z0-9_-]{11}$/.test(shortId)) return shortId;
    }
  } catch {
    return null;
  }
  return null;
}

async function fetchText(url: string): Promise<{ text: string; finalUrl: string } | null> {
  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
      headers: {
        "User-Agent": BROWSER_UA,
        "Accept-Language": "vi,en;q=0.8",
      },
    });
    if (!response.ok) return null;
    const text = (await response.text()).slice(0, 1_500_000);
    return { text, finalUrl: response.url };
  } catch {
    return null;
  }
}

async function resolveYoutubeVideoId(url: string): Promise<string | null> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (!isYoutubeHost(parsed.hostname)) return null;
  const direct = videoIdFromUrl(parsed.toString());
  if (direct) return direct;

  const page = await fetchText(parsed.toString());
  if (!page) return null;
  const fromFinal = videoIdFromUrl(page.finalUrl);
  if (fromFinal) return fromFinal;
  return page.text.match(/"videoId":"([a-zA-Z0-9_-]{11})"/)?.[1]
    ?? page.text.match(/watch\?v=([a-zA-Z0-9_-]{11})/)?.[1]
    ?? null;
}

async function fetchOembed(watchUrl: string): Promise<{ title?: string; author_name?: string; thumbnail_url?: string } | null> {
  try {
    const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

/** Read a public live link and, for YouTube, pull title plus any scheduled start. */
export async function inspectLiveUrl(raw: string): Promise<LiveLinkPreview | null> {
  const trimmed = raw.trim();
  let info = parseLiveStreamUrl(trimmed);
  if (!info) return null;

  let youtubeId = info.provider === "youtube" ? info.channelOrId ?? null : null;
  if (!youtubeId && /youtube\.com|youtu\.be/i.test(trimmed)) {
    youtubeId = await resolveYoutubeVideoId(trimmed);
    if (youtubeId) {
      const upgraded = parseLiveStreamUrl(`https://www.youtube.com/watch?v=${youtubeId}`);
      if (upgraded) info = upgraded;
    }
  }

  const preview: LiveLinkPreview = {
    provider: info.provider,
    providerLabel: info.providerLabel,
    canEmbed: info.canEmbed,
    externalUrl: info.externalUrl,
    embedUrl: info.embedUrl,
    title: null,
    author: null,
    thumbnailUrl: youtubeId ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg` : null,
    status: "unknown",
    scheduledStart: null,
    scheduledEnd: null,
    notice: info.notice ?? null,
  };

  if (!youtubeId) return preview;

  const watchUrl = `https://www.youtube.com/watch?v=${youtubeId}`;
  const [page, oembed] = await Promise.all([fetchText(watchUrl), fetchOembed(watchUrl)]);
  if (oembed) {
    preview.title = oembed.title ?? null;
    preview.author = oembed.author_name ?? null;
    preview.thumbnailUrl = oembed.thumbnail_url ?? preview.thumbnailUrl;
  }
  if (!page?.text) return preview;

  const meta = extractYoutubeLiveMeta(page.text);
  preview.status = classifyYoutubeLive(meta);
  preview.scheduledStart = meta.scheduledStart;
  preview.scheduledEnd = meta.scheduledEnd;
  return preview;
}
