import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import { randomUUID } from "crypto";
import {
    getColorRevisions,
    ColorConfigSchema,
    COLOR_REVISIONS_KEY,
    completeColorConfig,
    type ColorRevision,
} from "@/lib/color-config";
import { setPlatformSetting } from "@/lib/platform-settings";
import { z } from "zod";

function isAdmin(user: unknown) {
    const u = user as { role?: string; isAdmin?: boolean } | undefined;
    return u?.role === "ADMIN" || u?.isAdmin === true;
}

const SaveRevisionSchema = z.object({
    name: z.string().min(1).max(60),
    config: ColorConfigSchema,
});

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
    const parsed = SaveRevisionSchema.safeParse(body);

    if (!parsed.success) {
        return NextResponse.json(
            { error: "Invalid data.", details: parsed.error.issues },
            { status: 400 }
        );
    }

    const { name } = parsed.data;
    const config = completeColorConfig(parsed.data.config);

    // Read current revisions
    const revisions = await getColorRevisions();

    // Check limit (20 revisions for colors)
    if (revisions.length >= 20) {
        return NextResponse.json({ error: "Maximum of 20 color presets reached." }, { status: 400 });
    }

    // Create new revision
    const newRevision: ColorRevision = {
        id: randomUUID(),
        name,
        config,
        createdAt: new Date().toISOString(),
    };

    // Prepend new revision
    const updated = [newRevision, ...revisions];
    await setPlatformSetting(COLOR_REVISIONS_KEY, JSON.stringify(updated));

    return NextResponse.json({ revision: newRevision, revisions: updated }, { status: 201 });
}
