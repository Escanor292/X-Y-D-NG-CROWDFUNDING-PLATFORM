"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, MapPin, Search } from "lucide-react";
import "leaflet/dist/leaflet.css";

type Prediction = {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
};

type Picked = { label: string; lat: number; lng: number };

const DEFAULT_CENTER: [number, number] = [10.95717, 106.78906];
const DEFAULT_LABEL = "Đại học Lạc Hồng, Biên Hòa, Đồng Nai";

/**
 * Bản đồ xem thử cho phần cài đặt Goong: mở lên là thấy bản đồ thật, kiểm tra được
 * Maptiles style của Goong, gõ địa chỉ để thử autocomplete và bấm một gợi ý để xem điểm rơi.
 *
 * Lưu ý: Goong chỉ phát hành style vector (goong_map_web.json), không có endpoint tile
 * raster cho Leaflet (/assets/goong_map_web/{z}/{x}/{y}.png trả 404). Vì vậy nền bản đồ
 * dùng OpenStreetMap, còn Goong lo phần địa chỉ và được kiểm tra riêng bằng style JSON.
 */
export default function GoongMapPreview() {
  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState<{ maptilesKey: string | null; hasGeocoding: boolean } | null>(null);
  const [maptiles, setMaptiles] = useState<{ state: "idle" | "checking" | "ok" | "error"; detail: string }>({
    state: "idle",
    detail: "",
  });
  const [tiles, setTiles] = useState<{ loaded: number; failed: number; done: boolean }>({ loaded: 0, failed: 0, done: false });
  const [query, setQuery] = useState("");
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [note, setNote] = useState("");

  const mapBoxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);

  useEffect(() => {
    if (!open || config) return;
    fetch("/api/maps/config")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { maptilesKey?: string | null; hasGeocoding?: boolean } | null) => {
        const maptilesKey = data?.maptilesKey || null;
        setConfig({ maptilesKey, hasGeocoding: Boolean(data?.hasGeocoding) });
        if (!maptilesKey) {
          setMaptiles({ state: "error", detail: "Thiếu Maptiles Key" });
          return;
        }
        setMaptiles({ state: "checking", detail: "" });
        fetch(`https://tiles.goong.io/assets/goong_map_web.json?api_key=${encodeURIComponent(maptilesKey)}`)
          .then((res) => {
            setMaptiles(
              res.ok
                ? { state: "ok", detail: "HTTP 200" }
                : { state: "error", detail: `Maptiles trả HTTP ${res.status}` },
            );
          })
          .catch(() => setMaptiles({ state: "error", detail: "Không gọi được tiles.goong.io" }));
      })
      .catch(() => setConfig({ maptilesKey: null, hasGeocoding: false }));
  }, [open, config]);

  useEffect(() => {
    if (!open || !config || !mapBoxRef.current) return;
    let active = true;

    (async () => {
      const L = (await import("leaflet")).default;
      if (!active || !mapBoxRef.current) return;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      const map = L.map(mapBoxRef.current, {
        center: DEFAULT_CENTER,
        zoom: 13,
        zoomControl: true,
        attributionControl: false,
      });

      const layer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap",
      });

      setTiles({ loaded: 0, failed: 0, done: false });
      layer.on("load", () => {
        if (active) setTiles((current) => ({ ...current, done: true }));
      });
      layer.on("tileload", () => {
        if (active) setTiles((current) => ({ ...current, loaded: current.loaded + 1 }));
      });
      layer.on("tileerror", () => {
        if (active) setTiles((current) => ({ ...current, failed: current.failed + 1 }));
      });
      layer.addTo(map);

      // Leaflet mặc định tải marker-icon.png qua CSS; dưới Next/webpack đường dẫn đó 404
      // nên biểu tượng bị vỡ. Dùng divIcon SVG để không phụ thuộc file ảnh.
      const pinIcon = L.divIcon({
        className: "goong-preview-pin",
        html: '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="40" viewBox="0 0 24 32"><path d="M12 0C5.4 0 0 5.4 0 12c0 8.4 12 20 12 20s12-11.6 12-20C24 5.4 18.6 0 12 0z" fill="#0f766e"/><circle cx="12" cy="12" r="4.5" fill="#ffffff"/></svg>',
        iconSize: [30, 40],
        iconAnchor: [15, 40],
        popupAnchor: [0, -38],
      });

      const marker = L.marker(DEFAULT_CENTER, { icon: pinIcon }).addTo(map).bindPopup(DEFAULT_LABEL);
      markerRef.current = marker;
      mapRef.current = map;

      window.setTimeout(() => map.invalidateSize(), 80);
    })();

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
  }, [open, config]);

  useEffect(() => {
    if (!open) return;
    const text = query.trim();
    if (text.length < 2) {
      setPredictions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/maps/autocomplete?input=${encodeURIComponent(text)}&limit=5`);
        const data = res.ok ? await res.json() : null;
        setPredictions(Array.isArray(data?.predictions) ? data.predictions : []);
      } catch {
        setPredictions([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query, open]);

  const showPoint = (point: Picked) => {
    setPicked(point);
    if (!mapRef.current) return;
    mapRef.current.flyTo([point.lat, point.lng], 16, { duration: 0.8 });
    markerRef.current?.setLatLng([point.lat, point.lng]).bindPopup(point.label).openPopup();
  };

  const pickPrediction = async (prediction: Prediction) => {
    setPredictions([]);
    setQuery(prediction.description);
    setNote("");
    try {
      const res = await fetch(`/api/maps/autocomplete?place_id=${encodeURIComponent(prediction.placeId)}`);
      const data = res.ok ? await res.json() : null;
      const lat = Number(data?.detail?.lat);
      const lng = Number(data?.detail?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        setNote("Không lấy được toạ độ cho địa điểm này.");
        return;
      }
      showPoint({ label: data.detail.formattedAddress || prediction.description, lat, lng });
    } catch {
      setNote("Không gọi được API Place Detail.");
    }
  };

  const geocodeTypedAddress = async () => {
    const address = query.trim();
    if (address.length < 3) {
      setNote("Nhập địa chỉ dài từ 3 ký tự để chuyển thành toạ độ.");
      return;
    }
    setSearching(true);
    setNote("");
    try {
      const res = await fetch(`/api/maps/geocode?address=${encodeURIComponent(address)}`);
      const data = res.ok ? await res.json() : null;
      const lat = Number(data?.location?.lat);
      const lng = Number(data?.location?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        setNote("Không tìm thấy toạ độ cho địa chỉ này.");
        return;
      }
      showPoint({ label: data.location.formattedAddress || address, lat, lng });
    } catch {
      setNote("Không gọi được API Geocode.");
    } finally {
      setSearching(false);
    }
  };

  const maptilesStatus =
    maptiles.state === "ok"
      ? { tone: "text-emerald-800 bg-emerald-100", icon: <CheckCircle2 size={12} />, text: `Goong Maptiles OK (${maptiles.detail}) — style vector` }
      : maptiles.state === "checking"
        ? { tone: "text-slate-600 bg-slate-100", icon: <Loader2 size={12} className="animate-spin" />, text: "Đang kiểm tra Goong Maptiles..." }
        : { tone: "text-amber-800 bg-amber-100", icon: <AlertTriangle size={12} />, text: maptiles.detail || "Chưa có Maptiles Key" };

  const tilesStatus = tiles.failed > 0
    ? { tone: "text-amber-800 bg-amber-100", icon: <AlertTriangle size={12} />, text: `${tiles.failed} tile lỗi` }
    : tiles.done
      ? { tone: "text-emerald-800 bg-emerald-100", icon: <CheckCircle2 size={12} />, text: `Bản đồ đã tải ${tiles.loaded} tile` }
      : { tone: "text-slate-600 bg-slate-100", icon: <Loader2 size={12} className="animate-spin" />, text: "Đang tải bản đồ..." };

  return (
    <div className="mt-5 rounded-3xl border border-sky-100 bg-sky-50/40 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-black text-sky-900">
            <MapPin size={15} /> Xem thử bản đồ Goong
          </div>
          <p className="mt-1 text-xs text-sky-800/80">
            Mở bản đồ thật, kiểm tra Maptiles của Goong, gõ địa chỉ để thử gợi ý và chọn một gợi ý để xem điểm rơi trên bản đồ.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-sky-700 px-4 text-sm font-bold text-white transition hover:bg-sky-800"
        >
          <MapPin size={15} />
          {open ? "Đóng xem thử" : "Mở xem thử bản đồ"}
        </button>
      </div>

      {open && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.6875rem] font-black ${maptilesStatus.tone}`}>
              {maptilesStatus.icon}
              {maptilesStatus.text}
            </span>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.6875rem] font-black ${tilesStatus.tone}`}>
              {tilesStatus.icon}
              {tilesStatus.text}
            </span>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.6875rem] font-black ${config?.hasGeocoding ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
              {config?.hasGeocoding ? "Geocoding đã có khoá" : "Thiếu khoá Geocoding"}
            </span>
          </div>

          <div className="relative">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Gõ địa chỉ để thử gợi ý, ví dụ: Lạc Hồng"
                  className="h-10 w-full rounded-xl border border-sky-200 bg-white pl-9 pr-9 text-sm text-slate-800 outline-none focus:border-sky-500"
                />
                {searching && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-sky-600" />}
              </div>
              <button
                type="button"
                onClick={geocodeTypedAddress}
                disabled={searching}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-sky-300 bg-white px-3 text-xs font-bold text-sky-800 transition hover:bg-sky-100 disabled:opacity-60"
              >
                Chuyển thành toạ độ
              </button>
            </div>

            {predictions.length > 0 && (
              <ul className="absolute z-[500] mt-1 max-h-52 w-full overflow-auto rounded-xl border border-sky-200 bg-white py-1 shadow-lg">
                {predictions.map((prediction) => (
                  <li key={prediction.placeId}>
                    <button
                      type="button"
                      onClick={() => pickPrediction(prediction)}
                      className="w-full px-3 py-2 text-left text-xs hover:bg-sky-50"
                    >
                      <span className="block font-bold text-slate-800">{prediction.mainText}</span>
                      {prediction.secondaryText && <span className="block text-slate-500">{prediction.secondaryText}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {note && <p className="text-xs font-semibold text-amber-700">{note}</p>}

          <div className="relative z-0 h-[320px] w-full overflow-hidden rounded-2xl border border-sky-200">
            <div ref={mapBoxRef} className="h-full w-full" />
          </div>

          <p className="text-xs text-slate-600">
            {picked
              ? `Điểm đang xem: ${picked.label} — ${picked.lat.toFixed(5)}, ${picked.lng.toFixed(5)}`
              : "Bản đồ đang ở Đại học Lạc Hồng. Bấm một gợi ý để xem toạ độ. Nền bản đồ dùng OpenStreetMap vì Goong chỉ có style vector cho MapLibre/Mapbox GL."}
          </p>
        </div>
      )}
    </div>
  );
}
