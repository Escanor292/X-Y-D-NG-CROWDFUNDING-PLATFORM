import { NextResponse } from "next/server";
import { getPlatformStats } from "@/lib/platform-stats";

/**
 * GET /api/stats
 * Platform totals, cached for 5 minutes.
 * Query param: locale (vi|en) for number formatting
 */
export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const locale = searchParams.get("locale") || "vi";
        const statsData = await getPlatformStats(locale);
        return NextResponse.json(statsData, {
            headers: {
                "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
            },
        });
    } catch (error) {
        console.error("[GET /api/stats]", error);
        return NextResponse.json(
            { error: "Server error while loading stats" },
            { status: 500 },
        );
    }
}
