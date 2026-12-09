import { v2 as cloudinary } from "cloudinary";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { analyzeEkyc } from "@/lib/ekyc";
import { getEkycSession, saveAnalyze } from "@/lib/ekyc/session-store";
import { ekycDisabledResponse, isEkycEnabled } from "@/lib/platform-settings";
import { readIntegrationSettings } from "@/lib/integration-settings";

async function resolvePrivateKycUrl(url: string): Promise<string> {
  if (!url.startsWith("/api/admin/kyc/media")) return url;
  const match = url.match(/publicId=([^&]+)/);
  if (!match?.[1]) return url;
  const publicId = decodeURIComponent(match[1]);
  const settings = await readIntegrationSettings();
  if (!settings.cloudinaryCloudName || !settings.cloudinaryApiKey || !settings.cloudinaryApiSecret) {
    return url;
  }
  cloudinary.config({
    cloud_name: settings.cloudinaryCloudName,
    api_key: settings.cloudinaryApiKey,
    api_secret: settings.cloudinaryApiSecret,
  });
  return cloudinary.url(publicId, {
    type: "authenticated",
    sign_url: true,
    secure: true,
    expires_at: Math.floor(Date.now() / 1000) + 600,
  });
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!(await isEkycEnabled())) {
      return NextResponse.json(ekycDisabledResponse(), { status: 403 });
    }
    const userId = (session.user as { id: string }).id;
    const body = await request.json();
    const { sessionId, frontImageUrl, backImageUrl, selfieImageUrl, hint } = body || {};
    if (!sessionId || !frontImageUrl || !backImageUrl || !selfieImageUrl) {
      return NextResponse.json({ error: "Missing sessionId or CCCD / portrait photo." }, { status: 400 });
    }
    const rec = await getEkycSession(sessionId, userId);
    if (!rec) return NextResponse.json({ error: "eKYC session expired. Please start again." }, { status: 410 });
    try {
      const [resolvedFront, resolvedBack, resolvedSelfie] = await Promise.all([
        resolvePrivateKycUrl(frontImageUrl),
        resolvePrivateKycUrl(backImageUrl),
        resolvePrivateKycUrl(selfieImageUrl),
      ]);
      const result = await analyzeEkyc({
        sessionId,
        userId,
        frontImageUrl: resolvedFront,
        backImageUrl: resolvedBack,
        selfieImageUrl: resolvedSelfie,
        hint,
      });
      await saveAnalyze(sessionId, userId, result);
      return NextResponse.json({
        sessionId,
        provider: result.provider,
        quality: result.quality,
        ocr: result.ocr,
        livenessPassed: result.livenessPassed,
        livenessScore: result.livenessScore,
        faceMatchScore: result.faceMatchScore,
        verdict: result.verdict,
      });
    } catch (err) {
      console.error("[EKYC ANALYZE PROVIDER]", err);
      return NextResponse.json({ error: "The eKYC provider did not respond. Please submit your documents manually.", fallback: "manual" }, { status: 503 });
    }
  } catch (error: any) {
    console.error("[EKYC ANALYZE]", error);
    return NextResponse.json({ error: error.message || "Phan tich eKYC that bai" }, { status: 500 });
  }
}
