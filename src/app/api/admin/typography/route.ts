import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import {
    getTypographyConfig,
    getTypographyRevisions,
    DEFAULT_TYPOGRAPHY_CONFIG,
    TypographyConfigSchema,
    type TypographyConfig,
} from "@/lib/typography-config";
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
        getTypographyConfig(),
        getTypographyRevisions(),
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
        await setPlatformSetting("typography_active", JSON.stringify(DEFAULT_TYPOGRAPHY_CONFIG));
        revalidatePath("/", "layout");
        return NextResponse.json({ success: true, active: DEFAULT_TYPOGRAPHY_CONFIG });
    }

    // Handle apply action
    let configToApply: TypographyConfig | null = null;

    // Apply from revisionId
    if (body.revisionId) {
        const revisions = await getTypographyRevisions();
        const revision = revisions.find((r) => r.id === body.revisionId);
        if (!revision) {
            return NextResponse.json({ error: "Revision does not exist." }, { status: 404 });
        }
        configToApply = revision.config;
    }
    // Apply from direct config
    else if (body.config) {
        const parsed = TypographyConfigSchema.safeParse(body.config);
        if (!parsed.success) {
            return NextResponse.json(
                { error: "Invalid configuration.", details: parsed.error.issues },
                { status: 400 }
            );
        }
        configToApply = parsed.data;
    } else {
        return NextResponse.json(
            { error: "Missing revisionId or config." },
            { status: 400 }
        );
    }

    // Apply config
    await setPlatformSetting("typography_active", JSON.stringify(configToApply));
    revalidatePath("/", "layout");

    return NextResponse.json({ success: true, active: configToApply });
}
