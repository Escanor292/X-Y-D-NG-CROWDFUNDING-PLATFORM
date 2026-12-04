import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { userHasPermission } from "@/lib/permissions";
import {
  GhnApiError,
  listGhnDistricts,
  listGhnProvinces,
  listGhnWards,
} from "@/lib/shipping/ghn-api";

function isAdmin(user: unknown) {
  const u = user as { role?: string; isAdmin?: boolean } | undefined;
  return u?.role === "ADMIN" || u?.isAdmin === true;
}

/** Danh mục tỉnh/huyện/xã của GHN, dùng cho ô chọn khi tạo vận đơn thật. */
export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user || !isAdmin(session.user) || !(await userHasPermission(session.user, "admin.system"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const provinceId = Number(request.nextUrl.searchParams.get("provinceId")) || 0;
  const districtId = Number(request.nextUrl.searchParams.get("districtId")) || 0;

  try {
    if (districtId > 0) {
      return NextResponse.json({ wards: await listGhnWards(districtId) });
    }
    if (provinceId > 0) {
      return NextResponse.json({ districts: await listGhnDistricts(provinceId) });
    }
    return NextResponse.json({ provinces: await listGhnProvinces() });
  } catch (error) {
    const status = error instanceof GhnApiError ? error.status : 502;
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Không tải được danh mục GHN." },
      { status },
    );
  }
}
