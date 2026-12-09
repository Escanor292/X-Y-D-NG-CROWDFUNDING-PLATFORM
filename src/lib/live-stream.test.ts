import { classifyYoutubeLive, extractYoutubeLiveMeta, formatLiveSchedule } from "./live-stream";

describe("youtube live schedule", () => {
  const now = new Date("2026-10-23T03:00:00.000Z");

  it("reads a scheduled broadcast and keeps it upcoming", () => {
    const html = `"videoDetails":{"isLiveContent":true} "liveBroadcastDetails":{"isLiveNow":false,"startTimestamp":"2026-10-25T12:00:00+00:00","endTimestamp":"2026-10-25T13:00:00+00:00"}`;
    const meta = extractYoutubeLiveMeta(html);
    expect(meta.scheduledStart).toBe("2026-10-25T12:00:00+00:00");
    expect(meta.scheduledEnd).toBe("2026-10-25T13:00:00+00:00");
    expect(classifyYoutubeLive(meta, now)).toBe("scheduled");
  });

  it("marks an offline slate unix time as scheduled", () => {
    const html = `"isUpcoming":true "scheduledStartTime":"1793000000"`;
    const meta = extractYoutubeLiveMeta(html);
    expect(meta.scheduledStart).toBe(new Date(1793000000 * 1000).toISOString());
    expect(classifyYoutubeLive(meta, now)).toBe("scheduled");
  });

  it("marks a live-now broadcast as live even if a start time exists", () => {
    const html = `"liveBroadcastDetails":{"isLiveNow":true,"startTimestamp":"2026-10-23T02:00:00+00:00"}`;
    expect(classifyYoutubeLive(extractYoutubeLiveMeta(html), now)).toBe("live");
  });

  it("treats a normal upload as video", () => {
    const html = `"videoDetails":{"isLiveContent":false,"title":"Recap"}`;
    expect(classifyYoutubeLive(extractYoutubeLiveMeta(html), now)).toBe("video");
  });

  it("formats the schedule in Vietnam time", () => {
    const formatted = formatLiveSchedule("2026-10-25T12:00:00+00:00", now);
    expect(formatted?.relative).toBe("2 days left");
    expect(formatted?.absolute).toContain("2026");
    expect(formatted?.absolute).toContain("19:00");
  });
});
