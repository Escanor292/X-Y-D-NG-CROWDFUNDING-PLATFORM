import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  getGa4MeasurementId,
  getGoongApiKey,
  getGoongMaptilesKey,
  getSystemBanner,
  isEkycEnabled,
  isSimulationMode,
  prepareSystemBanner,
  setEkycEnabled,
  setGa4MeasurementId,
  setGoongApiKey,
  setGoongMaptilesKey,
  setSimulationMode,
  setSystemBanner,
} from "@/lib/platform-settings";
import { userHasPermission } from "@/lib/permissions";
import { normalizeGa4Id } from "@/lib/seo";

function isAdmin(user: unknown) {
  const u = user as { role?: string; isAdmin?: boolean } | undefined;
  return u?.role === "ADMIN" || u?.isAdmin === true;
}

export async function GET() {
  const session = await auth();
  if (!session?.user || !isAdmin(session.user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const [ekycEnabled, ga4MeasurementId, simulationMode, systemBanner, goongApiKey, goongMaptilesKey] = await Promise.all([
    isEkycEnabled(),
    getGa4MeasurementId(),
    isSimulationMode(),
    getSystemBanner(),
    getGoongApiKey(),
    getGoongMaptilesKey(),
  ]);
  return NextResponse.json({
    ekycEnabled,
    kycMode: ekycEnabled ? "EKYC" : "MANUAL",
    ga4MeasurementId: ga4MeasurementId || "",
    ga4Configured: Boolean(ga4MeasurementId),
    simulationMode,
    systemBanner,
    goongApiKey: goongApiKey || "",
    goongMaptilesKey: goongMaptilesKey || "",
    sitemapPath: "/sitemap.xml",
    robotsPath: "/robots.txt",
  });
}

export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session?.user || !isAdmin(session.user) || !(await userHasPermission(session.user, "admin.system"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const body = await request.json().catch(() => ({}));
    const hasEkyc = typeof body.ekycEnabled === "boolean";
    const hasGa4 = Object.prototype.hasOwnProperty.call(body, "ga4MeasurementId");
    const hasSimulation = typeof body.simulationMode === "boolean";
    const hasBanner = body.systemBanner && typeof body.systemBanner === "object";
    const hasGoongApiKey = Object.prototype.hasOwnProperty.call(body, "goongApiKey");
    const hasGoongMaptilesKey = Object.prototype.hasOwnProperty.call(body, "goongMaptilesKey");
    if (!hasEkyc && !hasGa4 && !hasSimulation && !hasBanner && !hasGoongApiKey && !hasGoongMaptilesKey) {
      return NextResponse.json({ error: "No fields to save." }, { status: 400 });
    }
    if (hasGa4) {
      const raw = String(body.ga4MeasurementId || "").trim();
      if (raw && !normalizeGa4Id(raw)) {
        return NextResponse.json({ error: "Invalid Measurement ID. Use the format G-XXXXXXXX." }, { status: 400 });
      }
    }

    let bannerValue = await getSystemBanner();
    if (hasBanner) {
      const prepared = prepareSystemBanner({
        enabled: Boolean(body.systemBanner.enabled),
        message: String(body.systemBanner.message || ""),
        href: String(body.systemBanner.href || ""),
      });
      if (!prepared.ok) return NextResponse.json({ error: prepared.error }, { status: 400 });
      bannerValue = prepared.value;
    }

    let ekycEnabled = await isEkycEnabled();
    let ga4MeasurementId = await getGa4MeasurementId();
    let simulationMode = await isSimulationMode();
    let goongApiKey = await getGoongApiKey();
    let goongMaptilesKey = await getGoongMaptilesKey();

    if (hasEkyc) ekycEnabled = await setEkycEnabled(body.ekycEnabled);
    if (hasSimulation) simulationMode = await setSimulationMode(body.simulationMode);
    if (hasBanner) bannerValue = await setSystemBanner(bannerValue);
    if (hasGa4) ga4MeasurementId = await setGa4MeasurementId(String(body.ga4MeasurementId || "").trim());
    if (hasGoongApiKey) goongApiKey = await setGoongApiKey(String(body.goongApiKey || "").trim());
    if (hasGoongMaptilesKey) goongMaptilesKey = await setGoongMaptilesKey(String(body.goongMaptilesKey || "").trim());

    return NextResponse.json({
      success: true,
      ekycEnabled,
      kycMode: ekycEnabled ? "EKYC" : "MANUAL",
      ga4MeasurementId: ga4MeasurementId || "",
      ga4Configured: Boolean(ga4MeasurementId),
      simulationMode,
      systemBanner: bannerValue,
      goongApiKey: goongApiKey || "",
      goongMaptilesKey: goongMaptilesKey || "",
      sitemapPath: "/sitemap.xml",
      robotsPath: "/robots.txt",
    });
  } catch (error) {
    console.error("[admin/settings]", error);
    return NextResponse.json({ error: "Could not save settings." }, { status: 500 });
  }
}
