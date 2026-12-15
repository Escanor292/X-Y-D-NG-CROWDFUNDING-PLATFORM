import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import {
    getColorConfig,
    getColorRevisions,
    DEFAULT_COLOR_CONFIG,
    ColorConfigSchema,
    COLOR_ACTIVE_KEY,
    completeColorConfig,
} from "@/lib/color-config";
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

    const [active, revisions] = await Promise.all([
        getColorConfig(),
        getColorRevisions(),
    ]);

    return NextResponse.json({ active, revisions });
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

    // Handle reset action
    if (body.action === "reset") {
        await setPlatformSetting(COLOR_ACTIVE_KEY, JSON.stringify(DEFAULT_COLOR_CONFIG));
        revalidatePath("/", "layout");
        return NextResponse.json({ success: true, active: DEFAULT_COLOR_CONFIG });
    }

    // Handle apply action
    let configToApply: ReturnType<typeof completeColorConfig> | null = null;

    // Apply from revisionId
    if (body.revisionId) {
        const revisions = await getColorRevisions();
        const revision = revisions.find((r) => r.id === body.revisionId);
        if (!revision) {
            return NextResponse.json({ error: "Saved version (Revision) does not exist." }, { status: 404 });
        }
        configToApply = completeColorConfig(revision.config);
    }
    // Apply from direct config
    else if (body.config) {
        const parsed = ColorConfigSchema.safeParse(body.config);
        if (!parsed.success) {
            return NextResponse.json(
                { error: "Invalid color configuration.", details: parsed.error.issues },
                { status: 400 }
            );
        }
        configToApply = completeColorConfig(parsed.data);
    } else {
        return NextResponse.json(
            { error: "Missing revisionId or config." },
            { status: 400 }
        );
    }

    // Apply config
    await setPlatformSetting(COLOR_ACTIVE_KEY, JSON.stringify(configToApply));
    revalidatePath("/", "layout");

    return NextResponse.json({ success: true, active: configToApply });
}
