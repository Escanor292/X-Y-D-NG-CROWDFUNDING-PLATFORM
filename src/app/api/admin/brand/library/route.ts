import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import { getPlatformSetting, setPlatformSetting } from "@/lib/platform-settings";
import {
    BRAND_LIBRARY_KEY,
    libraryAdd,
    libraryDelete,
    libraryRename,
    librarySetWordmark,
    mergeBrandLibrary,
    parseStoredAssets,
    type LibraryKind,
} from "@/lib/brand-library";

function isAdmin(user: unknown) {
    const actor = user as { role?: string; isAdmin?: boolean } | undefined;
    return actor?.role === "ADMIN" || actor?.isAdmin === true;
}

async function readLibrary() {
    const stored = parseStoredAssets(await getPlatformSetting(BRAND_LIBRARY_KEY));
    return { stored, items: mergeBrandLibrary(stored) };
}

export async function GET() {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!isAdmin(session.user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (!(await userHasPermission(session?.user as any, "admin.system"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { items } = await readLibrary();
    return NextResponse.json({ items });
}

export async function POST(request: NextRequest) {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!isAdmin(session.user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (!(await userHasPermission(session?.user as any, "admin.system"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await request.json().catch(() => ({}));
    const { stored } = await readLibrary();
    const action = String(body.action || "add");

    let next = stored;
    let error: string | undefined;
    if (action === "rename") {
        ({ stored: next, error } = libraryRename(stored, String(body.id || ""), String(body.title || "")));
    } else if (action === "wordmark") {
        ({ stored: next, error } = librarySetWordmark(stored, String(body.id || ""), body.hideWordmark === true));
    } else if (action === "delete") {
        ({ stored: next, error } = libraryDelete(stored, String(body.id || "")));
    } else {
        ({ stored: next, error } = libraryAdd(stored, {
            id: randomUUID(),
            kind: body.kind as LibraryKind,
            url: String(body.url || ""),
            title: String(body.title || ""),
            hideWordmark: body.hideWordmark === true,
        }));
    }

    if (error) return NextResponse.json({ error }, { status: 400 });
    await setPlatformSetting(BRAND_LIBRARY_KEY, JSON.stringify(next));
    return NextResponse.json({ success: true, items: mergeBrandLibrary(next) });
}
