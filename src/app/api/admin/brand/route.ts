import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import { BRAND_ACTIVE_KEY, getBrandConfig, getCampaignHeroSlides } from "@/lib/brand-config";
import { BrandConfigSchema, DEFAULT_BRAND_CONFIG } from "@/lib/brand-shared";
import { setPlatformSetting } from "@/lib/platform-settings";

function isAdmin(user: unknown) {
    const actor = user as { role?: string; isAdmin?: boolean } | undefined;
    return actor?.role === "ADMIN" || actor?.isAdmin === true;
}

export async function GET() {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isAdmin(session.user)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!(await userHasPermission(session?.user as any, "admin.system"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const [active, campaignSlides] = await Promise.all([
        getBrandConfig(),
        getCampaignHeroSlides(12),
    ]);
    return NextResponse.json({ active, campaignSlides });
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isAdmin(session.user)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!(await userHasPermission(session?.user as any, "admin.system"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await request.json().catch(() => ({}));
    let active = DEFAULT_BRAND_CONFIG;
    if (body.action !== "reset") {
        const parsed = BrandConfigSchema.safeParse(body.config);
        if (!parsed.success) {
            return NextResponse.json(
                { error: "Invalid brand configuration.", details: parsed.error.issues },
                { status: 400 },
            );
        }
        active = parsed.data;
    }

    await setPlatformSetting(BRAND_ACTIVE_KEY, JSON.stringify(active));
    revalidatePath("/", "layout");

    return NextResponse.json({ success: true, active });
}
