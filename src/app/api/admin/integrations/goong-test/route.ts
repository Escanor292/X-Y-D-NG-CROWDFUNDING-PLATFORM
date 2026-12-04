import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getGoongApiKey, getGoongMaptilesKey } from "@/lib/platform-settings";
import { isAdminActor } from "@/lib/payment/simulate-checkout";
import { userHasPermission } from "@/lib/permissions";

/**
 * One-click health check for the Goong keys stored in Admin → Platform settings.
 *
 * The normal helpers in `src/lib/goong.ts` cache results and swallow failures (they must never
 * break a page), so this route calls Goong directly and reports the HTTP status, the provider
 * status code and the latency of each endpoint the platform depends on.
 */

const BASE = "https://rsapi.goong.io";
const TIMEOUT_MS = 8000;

type GoongStep = {
  key: "geocode" | "autocomplete" | "place" | "directions" | "maptiles";
  label: string;
  ok: boolean;
  skipped?: boolean;
  status?: number | null;
  ms: number;
  message: string;
  sample?: string;
};

function text(value: unknown, max: number) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

async function callJson(url: string): Promise<{ ok: boolean; status: number | null; ms: number; data: any; error?: string }> {
  const started = Date.now();
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
      headers: { accept: "application/json" },
    });
    const raw = await response.text();
    let data: any = null;
    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      data = { raw: raw.slice(0, 300) };
    }
    return { ok: response.ok, status: response.status, ms: Date.now() - started, data };
  } catch (error) {
    const message = error instanceof Error ? error.message : "request failed";
    return { ok: false, status: null, ms: Date.now() - started, data: null, error: message };
  }
}

function providerMessage(data: any, fallback: string) {
  const status = typeof data?.status === "string" ? data.status : "";
  const message =
    (typeof data?.error_message === "string" && data.error_message) ||
    (typeof data?.message === "string" && data.message) ||
    (typeof data?.error === "string" && data.error) ||
    "";
  if (status && status !== "OK" && status !== "ZERO_RESULTS") return `Goong trả về ${status}${message ? `: ${message}` : ""}`;
  if (message) return message;
  if (typeof data?.raw === "string") return `Phản hồi không phải JSON: ${data.raw.slice(0, 160)}`;
  return fallback;
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user || !isAdminActor(session.user) || !(await userHasPermission(session.user, "admin.system"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const storedApiKey = (await getGoongApiKey())?.trim() || "";
  const storedMaptilesKey = (await getGoongMaptilesKey())?.trim() || "";
  const apiKey = text(body?.apiKey, 200) || storedApiKey;
  const maptilesKey = text(body?.maptilesKey, 200) || storedMaptilesKey;
  const address = text(body?.address, 200) || "Đại học Lạc Hồng, Biên Hòa, Đồng Nai";
  const input = text(body?.input, 80) || "Lạc Hồng";

  if (!apiKey) {
    return NextResponse.json({
      ok: false,
      steps: [
        {
          key: "geocode",
          label: "Geocoding",
          ok: false,
          ms: 0,
          message: "Chưa có Goong API Key. Dán key rồi bấm lưu hoặc kiểm tra lại.",
        },
      ],
      summary: "Chưa cấu hình Goong API Key.",
    });
  }

  const steps: GoongStep[] = [];

  const geocode = await callJson(
    `${BASE}/geocode?address=${encodeURIComponent(address)}&api_key=${encodeURIComponent(apiKey)}`,
  );
  const geoResult = geocode.data?.results?.[0];
  const geoLat = Number(geoResult?.geometry?.location?.lat);
  const geoLng = Number(geoResult?.geometry?.location?.lng);
  const geocodeOk = Boolean(geocode.ok && geoResult && Number.isFinite(geoLat) && Number.isFinite(geoLng));
  steps.push({
    key: "geocode",
    label: "Geocoding (địa chỉ → toạ độ)",
    ok: geocodeOk,
    status: geocode.status,
    ms: geocode.ms,
    message: geocodeOk
      ? providerMessage(geocode.data, "Geocode OK")
      : geocode.error || providerMessage(geocode.data, "Không tìm thấy toạ độ cho địa chỉ này."),
    sample: geocodeOk ? `${geoResult.formatted_address || address} → ${geoLat.toFixed(5)}, ${geoLng.toFixed(5)}` : address,
  });

  const autocomplete = await callJson(
    `${BASE}/Place/AutoComplete?api_key=${encodeURIComponent(apiKey)}&input=${encodeURIComponent(input)}&limit=5`,
  );
  const predictions: any[] = Array.isArray(autocomplete.data?.predictions) ? autocomplete.data.predictions : [];
  const firstPrediction = predictions.find((item) => item?.place_id);
  const autocompleteOk = Boolean(autocomplete.ok && firstPrediction);
  steps.push({
    key: "autocomplete",
    label: "Autocomplete (gợi ý địa chỉ)",
    ok: autocompleteOk,
    status: autocomplete.status,
    ms: autocomplete.ms,
    message: autocompleteOk
      ? `${predictions.length} gợi ý`
      : autocomplete.error || providerMessage(autocomplete.data, "Không có gợi ý nào cho từ khoá này."),
    sample: autocompleteOk ? String(firstPrediction.description || firstPrediction.structured_formatting?.main_text || "") : input,
  });

  if (firstPrediction) {
    const place = await callJson(
      `${BASE}/Place/Detail?place_id=${encodeURIComponent(String(firstPrediction.place_id))}&api_key=${encodeURIComponent(apiKey)}`,
    );
    const detail = place.data?.result;
    const placeOk = Boolean(place.ok && detail?.geometry?.location?.lat != null);
    steps.push({
      key: "place",
      label: "Place Detail (chi tiết địa điểm)",
      ok: placeOk,
      status: place.status,
      ms: place.ms,
      message: placeOk
        ? providerMessage(place.data, "Place Detail OK")
        : place.error || providerMessage(place.data, "Không lấy được chi tiết địa điểm."),
      sample: placeOk ? String(detail.formatted_address || detail.name || "") : "",
    });
  } else {
    steps.push({
      key: "place",
      label: "Place Detail (chi tiết địa điểm)",
      ok: false,
      skipped: true,
      ms: 0,
      message: "Bỏ qua vì Autocomplete không trả về place_id.",
    });
  }

  const directionOrigin = geocodeOk ? `${geoLat},${geoLng}` : "10.95717,106.78906";
  const directionDestination = "10.7769,106.7009";
  const directions = await callJson(
    `${BASE}/Direction?origin=${directionOrigin}&destination=${directionDestination}&vehicle=car&api_key=${encodeURIComponent(apiKey)}`,
  );
  const route = directions.data?.routes?.[0];
  const routePolyline = String(route?.overview_polyline?.points || "");
  const routeDistance = Number(route?.legs?.[0]?.distance?.value) || 0;
  const directionsOk = Boolean(directions.ok && routePolyline);
  steps.push({
    key: "directions",
    label: "Directions (chỉ đường theo đường bộ)",
    ok: directionsOk,
    status: directions.status,
    ms: directions.ms,
    message: directionsOk
      ? `Có lộ trình ${(routeDistance / 1000).toFixed(1)} km`
      : directions.error || providerMessage(directions.data, "Không lấy được lộ trình đường bộ."),
    sample: directionsOk ? `${routePolyline.length} ký tự polyline` : "",
  });

  if (!maptilesKey) {
    steps.push({
      key: "maptiles",
      label: "Maptiles (bản đồ theo dõi đơn)",
      ok: false,
      skipped: true,
      ms: 0,
      message: "Chưa có Goong Maptiles Key. Bản đồ sẽ không hiện, phần địa chỉ vẫn chạy.",
    });
  } else {
    const tiles = await callJson(
      `https://tiles.goong.io/assets/goong_map_web.json?api_key=${encodeURIComponent(maptilesKey)}`,
    );
    const styleLoaded = Boolean(tiles.ok && tiles.data && typeof tiles.data === "object" && !tiles.data?.raw);
    steps.push({
      key: "maptiles",
      label: "Maptiles (bản đồ theo dõi đơn)",
      ok: styleLoaded,
      status: tiles.status,
      ms: tiles.ms,
      message: styleLoaded
        ? "Style bản đồ tải được. Maptiles Key hợp lệ."
        : tiles.error || providerMessage(tiles.data, "Maptiles Key không tải được style bản đồ."),
      sample: styleLoaded ? String(tiles.data?.name || "goong_map_web") : "",
    });
  }

  const failed = steps.filter((step) => !step.ok && !step.skipped);
  return NextResponse.json({
    ok: failed.length === 0,
    checkedAt: new Date().toISOString(),
    keySource: text(body?.apiKey, 200) ? "form" : "stored",
    steps,
    summary:
      failed.length === 0
        ? "Tất cả API Goong đang dùng trả lời bình thường."
        : `${failed.length} API lỗi: ${failed.map((step) => step.label).join(", ")}.`,
  });
}
