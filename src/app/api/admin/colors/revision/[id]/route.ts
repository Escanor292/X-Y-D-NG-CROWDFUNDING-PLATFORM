import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import {
    getColorConfig,
    getColorRevisions,
    COLOR_REVISIONS_KEY,
} from "@/lib/color-config";
import { setPlatformSetting } from "@/lib/platform-settings";

function isAdmin(user: unknown) {
    const u = user as { role?: string; isAdmin?: boolean } | undefined;
    return u?.role === "ADMIN" || u?.isAdmin === true;
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth();
    if (!session?.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isAdmin(session.user)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!(await userHasPermission(session?.user as any, "admin.system"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await params;

    // Read current revisions and active config
    const [revisions, activeConfig] = await Promise.all([
        getColorRevisions(),
        getColorConfig(),
    ]);

    // Find the revision to delete
    const revisionToDelete = revisions.find((r) => r.id === id);
    if (!revisionToDelete) {
        return NextResponse.json({ error: "Saved version (Revision) does not exist." }, { status: 404 });
    }

    // Check if it's the active revision (deep comparison)
    const isActive = JSON.stringify(revisionToDelete.config) === JSON.stringify(activeConfig);
    if (isActive) {
        return NextResponse.json(
            { error: "Could not delete the active saved version (active)." },
            { status: 409 }
        );
    }

    // Remove the revision
    const updated = revisions.filter((r) => r.id !== id);
    await setPlatformSetting(COLOR_REVISIONS_KEY, JSON.stringify(updated));

    return NextResponse.json({ success: true, revisions: updated });
}
