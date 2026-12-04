import { NextRequest, NextResponse } from "next/server";
import { calculateGhnShippingFee } from "@/lib/shipping/ghn";
import { redisRateLimit } from "@/lib/redis";

const RATE_LIMIT = { limit: 30, windowSeconds: 60 };

function clientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

export async function POST(req: NextRequest) {
  try {
    const limited = await redisRateLimit(
      `rate_limit:shipping-calculate:${clientIp(req)}`,
      RATE_LIMIT.limit,
      RATE_LIMIT.windowSeconds
    );
    if (limited === "limited") {
      return NextResponse.json(
        { error: "Too many shipping fee requests. Please try again in a minute." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const result = await calculateGhnShippingFee(body);

    return NextResponse.json({
      success: true,
      shippingFee: result.fee,
      currency: "VND",
      carrier: result.carrier,
      isSimulated: result.isSimulated,
      estimatedDelivery: result.estimatedDelivery,
    });
  } catch (err) {
    // SEC: never forward internal error details (carrier credentials, stack) to the client.
    console.error("[POST /api/shipping/calculate]", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not calculate the shipping fee." }, { status: 500 });
  }
}
