import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import {
    getRadiusConfig,
    DEFAULT_RADIUS_CONFIG,
    RadiusConfigSchema,
    completeRadiusConfig,
    RADIUS_ACTIVE_KEY,
} from "@/lib/radius-config";
import { setPlatformSetting } from "@/lib/platform-settings";

function isAdmin(user: unknown) {
    const u = user as { role?: string; isAdmin?: boolean } | undefined;
    return u?.role === "ADMIN" || u?.isAdmin === true;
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

    const active = await getRadiusConfig();
    return NextResponse.json({ active });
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

    if (body.action === "reset") {
        await setPlatformSetting(RADIUS_ACTIVE_KEY, JSON.stringify(DEFAULT_RADIUS_CONFIG));
        revalidatePath("/", "layout");
        return NextResponse.json({ success: true, active: DEFAULT_RADIUS_CONFIG });
    }

    if (!body.config) {
        return NextResponse.json({ error: "Missing radius config." }, { status: 400 });
    }

    const parsed = RadiusConfigSchema.safeParse(body.config);
    if (!parsed.success) {
        return NextResponse.json(
            { error: "Invalid radius configuration.", details: parsed.error.issues },
            { status: 400 }
        );
    }

    const configToApply = completeRadiusConfig(parsed.data);
    await setPlatformSetting(RADIUS_ACTIVE_KEY, JSON.stringify(configToApply));
    revalidatePath("/", "layout");

    return NextResponse.json({ success: true, active: configToApply });
}
