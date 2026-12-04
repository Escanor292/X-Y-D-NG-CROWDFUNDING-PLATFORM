import crypto from "crypto";
import { cacheGet, cacheSet } from "@/lib/redis-cache";
import { getGoongApiKey, getGoongMaptilesKey } from "@/lib/platform-settings";

const GOONG_BASE_URL = "https://rsapi.goong.io";
const REQUEST_TIMEOUT_MS = 5000;
const GEOCODE_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const AUTOCOMPLETE_TTL_SECONDS = 60 * 60; // 1 hour
const DIRECTIONS_TTL_SECONDS = 60 * 60; // 1 hour

export interface GoongGeocodeResult {
  lat: number;
  lng: number;
  formattedAddress: string;
}

export interface GoongAutocompletePrediction {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
  province?: string;
  commune?: string;
  district?: string;
}

export type GoongVehicle = "car" | "bike" | "truck" | "taxi";

export interface GoongDirectionsResult {
  /** Toạ độ dạng [lat, lng] theo đường bộ, dùng trực tiếp cho Leaflet. */
  points: [number, number][];
  distanceMeters: number;
  durationSeconds: number;
  vehicle: GoongVehicle;
}

export interface GoongPlaceDetail {
  placeId: string;
  name: string;
  formattedAddress: string;
  lat: number;
  lng: number;
  province?: string;
  commune?: string;
  district?: string;
}

function hashKey(prefix: string, raw: string): string {
  const digest = crypto.createHash("sha256").update(raw.trim().toLowerCase()).digest("hex").slice(0, 24);
  return `cfvn:goong:${prefix}:${digest}`;
}

export async function getGoongClientConfig(): Promise<{
  maptilesKey: string | null;
  hasGeocoding: boolean;
}> {
  const [maptilesKey, apiKey] = await Promise.all([getGoongMaptilesKey(), getGoongApiKey()]);
  return {
    maptilesKey: maptilesKey?.trim() || null,
    hasGeocoding: Boolean(apiKey?.trim()),
  };
}

export async function geocodeAddress(address: string): Promise<GoongGeocodeResult | null> {
  const clean = address.trim();
  if (!clean) return null;

  const apiKey = (await getGoongApiKey())?.trim();
  if (!apiKey) return null;

  const cacheKey = hashKey("geocode", clean);
  const cached = await cacheGet<GoongGeocodeResult>(cacheKey);
  if (cached && Number.isFinite(cached.lat) && Number.isFinite(cached.lng)) {
    return cached;
  }

  try {
    const url = `${GOONG_BASE_URL}/geocode?address=${encodeURIComponent(clean)}&api_key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      status?: string;
      results?: Array<{
        formatted_address?: string;
        geometry?: { location?: { lat?: number; lng?: number } };
      }>;
    };

    const first = data.results?.[0];
    const lat = first?.geometry?.location?.lat;
    const lng = first?.geometry?.location?.lng;
    if (typeof lat !== "number" || typeof lng !== "number" || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return null;
    }

    const result: GoongGeocodeResult = {
      lat,
      lng,
      formattedAddress: first?.formatted_address || clean,
    };
    await cacheSet(cacheKey, result, GEOCODE_TTL_SECONDS);
    return result;
  } catch (error) {
    console.warn("[Goong geocode]", (error as Error).message);
    return null;
  }
}

export async function autocompletePlaces(input: string, limit = 6): Promise<GoongAutocompletePrediction[]> {
  const clean = input.trim();
  if (clean.length < 2) return [];

  const apiKey = (await getGoongApiKey())?.trim();
  if (!apiKey) return [];

  const clampedLimit = Math.min(Math.max(1, limit), 10);
  const cacheKey = hashKey("ac", `${clampedLimit}:${clean}`);
  const cached = await cacheGet<GoongAutocompletePrediction[]>(cacheKey);
  if (Array.isArray(cached)) return cached;

  try {
    const url = `${GOONG_BASE_URL}/Place/AutoComplete?api_key=${encodeURIComponent(apiKey)}&input=${encodeURIComponent(clean)}&limit=${clampedLimit}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      status?: string;
      predictions?: Array<{
        place_id?: string;
        description?: string;
        structured_formatting?: { main_text?: string; secondary_text?: string };
        compound?: { province?: string; commune?: string; district?: string };
      }>;
    };

    const predictions: GoongAutocompletePrediction[] = (data.predictions || [])
      .filter((item) => item.place_id && item.description)
      .map((item) => ({
        placeId: item.place_id!,
        description: item.description!,
        mainText: item.structured_formatting?.main_text || item.description!,
        secondaryText: item.structured_formatting?.secondary_text || "",
        province: item.compound?.province,
        commune: item.compound?.commune,
        district: item.compound?.district,
      }));

    await cacheSet(cacheKey, predictions, AUTOCOMPLETE_TTL_SECONDS);
    return predictions;
  } catch (error) {
    console.warn("[Goong autocomplete]", (error as Error).message);
    return [];
  }
}

export async function getPlaceDetail(placeId: string): Promise<GoongPlaceDetail | null> {
  const clean = placeId.trim();
  if (!clean) return null;

  const apiKey = (await getGoongApiKey())?.trim();
  if (!apiKey) return null;

  const cacheKey = hashKey("detail", clean);
  const cached = await cacheGet<GoongPlaceDetail>(cacheKey);
  if (cached) return cached;

  try {
    const url = `${GOONG_BASE_URL}/Place/Detail?place_id=${encodeURIComponent(clean)}&api_key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      result?: {
        place_id?: string;
        name?: string;
        formatted_address?: string;
        geometry?: { location?: { lat?: number; lng?: number } };
        compound?: { province?: string; commune?: string; district?: string };
      };
    };

    const r = data.result;
    const lat = r?.geometry?.location?.lat;
    const lng = r?.geometry?.location?.lng;
    if (!r || typeof lat !== "number" || typeof lng !== "number") return null;

    const detail: GoongPlaceDetail = {
      placeId: r.place_id || clean,
      name: r.name || "",
      formattedAddress: r.formatted_address || "",
      lat,
      lng,
      province: r.compound?.province,
      commune: r.compound?.commune,
      district: r.compound?.district,
    };

    await cacheSet(cacheKey, detail, GEOCODE_TTL_SECONDS);
    return detail;
  } catch (error) {
    console.warn("[Goong place detail]", (error as Error).message);
    return null;
  }
}

/** Giải mã chuỗi polyline kiểu Google/Goong thành mảng [lat, lng]. */
export function decodePolyline(encoded: string): [number, number][] {
  const points: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    result = 0;
    shift = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;

    points.push([lat / 1e5, lng / 1e5]);
  }

  return points;
}

/**
 * Chỉ đường theo đường bộ (Goong Directions). Trả về null khi chưa có key hoặc Goong từ chối,
 * để phía UI tự rơi về đường nối thẳng giữa các mốc.
 */
export async function getDirections(
  origin: [number, number],
  destination: [number, number],
  vehicle: GoongVehicle = "car",
): Promise<GoongDirectionsResult | null> {
  const [originLat, originLng] = origin;
  const [destLat, destLng] = destination;
  if (![originLat, originLng, destLat, destLng].every((value) => Number.isFinite(value))) return null;

  const apiKey = (await getGoongApiKey())?.trim();
  if (!apiKey) return null;

  const round = (value: number) => value.toFixed(5);
  const cacheKey = hashKey("dir", `${vehicle}:${round(originLat)},${round(originLng)}>${round(destLat)},${round(destLng)}`);
  const cached = await cacheGet<GoongDirectionsResult>(cacheKey);
  if (cached && Array.isArray(cached.points) && cached.points.length > 1) return cached;

  try {
    const url =
      `${GOONG_BASE_URL}/Direction?origin=${round(originLat)},${round(originLng)}` +
      `&destination=${round(destLat)},${round(destLng)}&vehicle=${vehicle}` +
      `&api_key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      status?: string;
      routes?: Array<{
        overview_polyline?: { points?: string };
        legs?: Array<{ distance?: { value?: number }; duration?: { value?: number } }>;
      }>;
    };

    const route = data.routes?.[0];
    const encoded = route?.overview_polyline?.points;
    if (!encoded) return null;

    const points = decodePolyline(encoded);
    if (points.length < 2) return null;

    const result: GoongDirectionsResult = {
      points,
      distanceMeters: Number(route?.legs?.[0]?.distance?.value) || 0,
      durationSeconds: Number(route?.legs?.[0]?.duration?.value) || 0,
      vehicle,
    };
    await cacheSet(cacheKey, result, DIRECTIONS_TTL_SECONDS);
    return result;
  } catch (error) {
    console.warn("[Goong directions]", (error as Error).message);
    return null;
  }
}
