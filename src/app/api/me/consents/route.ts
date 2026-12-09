import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  CURRENT_POLICY_VERSION,
  extractRequestMeta,
  getLatestUserConsentMap,
  isConsentPurpose,
  listUserConsents,
  recordConsent,
} from "@/lib/compliance/consent";

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function GET() {
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401, headers: NO_STORE });
  }
  const [latest, history] = await Promise.all([
    getLatestUserConsentMap(userId),
    listUserConsents(userId),
  ]);
  return NextResponse.json(
    {
      policyVersion: CURRENT_POLICY_VERSION,
      latest,
      history: history.slice(0, 50),
    },
    { headers: NO_STORE },
  );
}

export async function POST(request: NextRequest) {
  const session = await auth().catch(() => null);
  const userId = (session?.user as { id?: string } | undefined)?.id || null;
  const body = await request.json().catch(() => ({}));
  const purpose = body?.purpose;
  const granted = body?.granted === true;

  if (!isConsentPurpose(purpose)) {
    return NextResponse.json({ error: "Mục đích đồng ý không hợp lệ." }, { status: 400, headers: NO_STORE });
  }

  // Cho phép ghi nhận ẩn danh cho Cookie Banner / Guest Checkout
  const guestIdentifier =
    !userId && typeof body?.guestIdentifier === "string"
      ? body.guestIdentifier.trim().slice(0, 250)
      : !userId
        ? "anonymous-browser"
        : null;

  const { ipAddress, userAgent } = extractRequestMeta(request.headers);
  await recordConsent({
    userId,
    guestIdentifier,
    purpose,
    granted,
    policyVersion: CURRENT_POLICY_VERSION,
    ipAddress,
    userAgent,
  });

  return NextResponse.json(
    { ok: true, purpose, granted, policyVersion: CURRENT_POLICY_VERSION },
    { headers: NO_STORE },
  );
}
