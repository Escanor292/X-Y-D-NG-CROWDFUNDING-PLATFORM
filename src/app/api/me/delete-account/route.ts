import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { anonymizeAndDeleteAccount } from "@/lib/compliance/dsr";

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function POST(request: NextRequest) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
  if (!user?.id) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401, headers: NO_STORE });
  }
  if (user.role === "ADMIN" || user.isAdmin) {
    return NextResponse.json(
      { error: "Tài khoản quản trị không thể tự xóa trực tiếp. Vui lòng chuyển quyền quản trị trước." },
      { status: 400, headers: NO_STORE },
    );
  }

  const body = await request.json().catch(() => ({}));
  if (body?.confirm !== "XOA TAI KHOAN") {
    return NextResponse.json(
      { error: 'Vui lòng nhập chính xác "XOA TAI KHOAN" để xác nhận xóa dữ liệu.' },
      { status: 400, headers: NO_STORE },
    );
  }

  const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 500) : null;
  await anonymizeAndDeleteAccount(user.id, reason);

  return NextResponse.json(
    {
      ok: true,
      message:
        "Tài khoản và dữ liệu cá nhân (bao gồm ảnh KYC, địa chỉ, tài khoản ngân hàng đã lưu) đã được xóa/ẩn danh hóa theo Luật 91/2025/QH15. Chứng từ kế toán tối thiểu được giữ theo Luật Kế toán.",
    },
    { headers: NO_STORE },
  );
}
