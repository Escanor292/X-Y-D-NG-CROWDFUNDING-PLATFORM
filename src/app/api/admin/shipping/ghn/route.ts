import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import { quoteGhnFee } from "@/lib/shipping/ghn";
import {
  getGhnRuntimeConfig,
  ghnSettingsForClient,
  normalizeGhnSettings,
  readGhnSettings,
  saveGhnSettings,
} from "@/lib/shipping/ghn-settings";

function isAdmin(user: unknown) {
  const u = user as { role?: string; isAdmin?: boolean } | undefined;
  return u?.role === "ADMIN" || u?.isAdmin === true;
}

async function guard() {
  const session = await auth();
  if (!session?.user || !isAdmin(session.user) || !(await userHasPermission(session.user, "admin.system"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return null;
}

export async function GET() {
  const denied = await guard();
  if (denied) return denied;

  const runtime = await getGhnRuntimeConfig();
  return NextResponse.json({
    ...ghnSettingsForClient(runtime.settings, runtime),
    storedToken: runtime.settings.token || "",
    shopIdFromEnv: Boolean(process.env.GHN_SHOP_ID),
    tokenFromEnv: Boolean(process.env.GHN_API_TOKEN),
  });
}

export async function PATCH(request: NextRequest) {
  const denied = await guard();
  if (denied) return denied;

  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const current = await readGhnSettings();

    // Ô token để trống = giữ khoá đang lưu; gửi clearToken = xoá hẳn.
    const rawToken = typeof body.token === "string" ? body.token.trim() : "";
    const token = body.clearToken === true ? "" : rawToken || current.token;

    const next = await saveGhnSettings(
      normalizeGhnSettings({
        ...current,
        ...body,
        token,
      } as Parameters<typeof normalizeGhnSettings>[0]),
    );

    const runtime = await getGhnRuntimeConfig();
    return NextResponse.json({
      success: true,
      ...ghnSettingsForClient(next, runtime),
      storedToken: next.token || "",
      shopIdFromEnv: Boolean(process.env.GHN_SHOP_ID),
      tokenFromEnv: Boolean(process.env.GHN_API_TOKEN),
    });
  } catch (error) {
    console.error("[admin/shipping/ghn]", error);
    return NextResponse.json({ error: "Không lưu được cấu hình GHN." }, { status: 500 });
  }
}

/** Gọi thử một báo giá thật để biết token/shop id có dùng được không. */
export async function POST(request: NextRequest) {
  const denied = await guard();
  if (denied) return denied;

  const body = (await request.json().catch(() => ({}))) as {
    toDistrictId?: number;
    toWardCode?: string;
    weightGrams?: number;
  };

  const runtime = await getGhnRuntimeConfig();
  if (!runtime.token) {
    return NextResponse.json({ ok: false, error: "Chưa có token GHN. Dán token rồi lưu trước." }, { status: 400 });
  }
  if (!runtime.shopId) {
    return NextResponse.json({ ok: false, error: "Chưa có ShopId GHN. Điền ShopId rồi lưu trước." }, { status: 400 });
  }

  const settings = runtime.settings;
  try {
    const fee = await quoteGhnFee({
      token: runtime.token,
      shopId: runtime.shopId,
      fromDistrictId: settings.fromDistrictId,
      toDistrictId: Number(body.toDistrictId) || 1444,
      toWardCode: String(body.toWardCode || "20101"),
      weightGrams: Number(body.weightGrams) || settings.defaultWeightGrams,
      serviceType: settings.serviceType,
    });
    return NextResponse.json({
      ok: true,
      fee,
      carrier: "GHN",
      serviceType: settings.serviceType,
      fromDistrictId: settings.fromDistrictId,
      toDistrictId: Number(body.toDistrictId) || 1444,
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "GHN không phản hồi." },
      { status: 502 },
    );
  }
}
