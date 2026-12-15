import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import { randomUUID } from "crypto";
import {
    getTypographyRevisions,
    TypographyConfigSchema,
    type TypographyRevision,
} from "@/lib/typography-config";
import { setPlatformSetting } from "@/lib/platform-settings";
import { z } from "zod";

function isAdmin(user: unknown) {
    const u = user as { role?: string; isAdmin?: boolean } | undefined;
    return u?.role === "ADMIN" || u?.isAdmin === true;
}

const SaveRevisionSchema = z.object({
    name: z.string().min(1).max(50),
    config: TypographyConfigSchema,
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

    const { name, config } = parsed.data;

    // Read current revisions
    const revisions = await getTypographyRevisions();

    // Check limit
    if (revisions.length >= 10) {
        return NextResponse.json({ error: "Maximum of 10 presets reached." }, { status: 400 });
    }

    // Create new revision
    const newRevision: TypographyRevision = {
        id: randomUUID(),
        name,
        config,
        createdAt: new Date().toISOString(),
    };

    // Append and save
    const updated = [...revisions, newRevision];
    await setPlatformSetting("typography_revisions", JSON.stringify(updated));

    return NextResponse.json({ revision: newRevision, revisions: updated }, { status: 201 });
}
