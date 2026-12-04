import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { parseAssistantTelemetryPayload } from "@/lib/assistant-telemetry-contract";
import { redisRateLimit } from "@/lib/redis";

const RATE_LIMIT = { limit: 60, windowSeconds: 60 };


const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
} as const;

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const limited = await redisRateLimit(
    `rate_limit:assistant-telemetry:${ip}`,
    RATE_LIMIT.limit,
    RATE_LIMIT.windowSeconds
  );
  if (limited === "limited") {
    return NextResponse.json({ error: "Too many telemetry events." }, { status: 429, headers });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (!Number.isFinite(contentLength) || contentLength > 1024) return NextResponse.json({ error: "Invalid telemetry data." }, { status: 413, headers });
  try {
    const payload = parseAssistantTelemetryPayload(await request.json());
    if (!payload) return NextResponse.json({ error: "Invalid telemetry data." }, { status: 400, headers });
    await prisma.assistant_telemetry_events.create({
      data: {
        assistant: "platform-help",
        eventType: payload.event,
        metadata: JSON.stringify({
          ...(payload.contextTraceCount === undefined ? {} : { contextTraceCount: payload.contextTraceCount }),
          ...(payload.hasAction === undefined ? {} : { hasAction: payload.hasAction }),
        }),
      },
    });
    return NextResponse.json({ accepted: true }, { status: 202, headers });
  } catch (error) {
    console.error("[POST /api/public/assistant-telemetry]", error);
    return NextResponse.json({ error: "Could not record telemetry." }, { status: 503, headers });
  }
}
