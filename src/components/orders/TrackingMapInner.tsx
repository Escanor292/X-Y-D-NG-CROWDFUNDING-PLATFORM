'use client';

import { useEffect, useRef, useState } from 'react';
import type { ShippingTrackingData } from '@/lib/shipping-tracker';
import 'leaflet/dist/leaflet.css';

interface TrackingMapInnerProps {
  data: ShippingTrackingData;
  activeCheckpointIndex: number;
  onSelectCheckpoint?: (index: number) => void;
  goongMaptilesKey?: string | null;
}

function pointAtFraction(points: [number, number][], fraction: number): [number, number] {
  if (points.length === 0) return [0, 0];
  const clamped = Math.min(Math.max(fraction, 0), 1);
  const index = Math.min(points.length - 1, Math.round(clamped * (points.length - 1)));
  return points[index];
}

export default function TrackingMapInner({
  data,
  activeCheckpointIndex,
  onSelectCheckpoint,
  goongMaptilesKey,
}: TrackingMapInnerProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const [resolvedMaptilesKey, setResolvedMaptilesKey] = useState<string | null | undefined>(goongMaptilesKey);
  const [routeSource, setRouteSource] = useState<'estimated' | 'directions'>('estimated');
  const [routeMeta, setRouteMeta] = useState<{ km: number; minutes: number } | null>(null);

  useEffect(() => {
    if (goongMaptilesKey !== undefined) {
      setResolvedMaptilesKey(goongMaptilesKey);
      return;
    }
    let active = true;
    fetch('/api/maps/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg: { maptilesKey?: string | null } | null) => {
        if (active) setResolvedMaptilesKey(cfg?.maptilesKey || null);
      })
      .catch(() => {
        if (active) setResolvedMaptilesKey(null);
      });
    return () => {
      active = false;
    };
  }, [goongMaptilesKey]);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (resolvedMaptilesKey === undefined) return;

    let isMounted = true;

    async function initMap() {
      const L = (await import('leaflet')).default;
      if (!isMounted || !mapContainerRef.current) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const centerCoords: [number, number] = data.routeCoordinates[activeCheckpointIndex] || data.routeCoordinates[0] || [16.0, 107.0];
      const map = L.map(mapContainerRef.current, {
        center: centerCoords,
        zoom: 7,
        zoomControl: false,
        attributionControl: false,
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // Goong không phát hành tile raster cho Leaflet (endpoint .png trả 404), nên nền bản đồ
      // dùng OpenStreetMap; Goong lo geocode/autocomplete và chỉ đường theo đường bộ.
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        minZoom: 0,
        attribution: '© OpenStreetMap',
      }).addTo(map);

      const drawLeg = (
        coords: [number, number][],
        tone: { color: string; halo: string; dash: string },
      ) => {
        const layers = [];
        layers.push(
          L.polyline(coords, {
            color: tone.halo,
            weight: 6,
            opacity: 0.3,
            lineCap: 'round',
            lineJoin: 'round',
          }).addTo(map),
        );
        layers.push(
          L.polyline(coords, {
            color: tone.color,
            weight: 4,
            opacity: 0.9,
            dashArray: tone.dash,
            lineCap: 'round',
          }).addTo(map),
        );
        return layers;
      };

      const cs = getComputedStyle(document.documentElement);
      const cssVar = (name: string, fb: string) => cs.getPropertyValue(name).trim() || fb;

      const forwardTone = {
        color: cssVar('--app-pgreen', '#2E8B57'),
        halo: cssVar('--app-pgreen', '#2E8B57'),
        dash: '8, 12',
      };
      const returnTone = { color: '#D97706', halo: '#F59E0B', dash: '6, 10' };

      const returnStart = data.checkpoints.findIndex((c) => c.isReturn);
      const hasReturnLeg = returnStart > 0;

      // Vẽ đường nối thẳng trước để bản đồ có hình ngay, sau đó thay bằng đường bộ thật.
      const estimatedLayers: any[] = [];
      if (data.routeCoordinates.length > 1) {
        if (hasReturnLeg) {
          estimatedLayers.push(...drawLeg(data.routeCoordinates.slice(0, returnStart + 1), forwardTone));
          estimatedLayers.push(...drawLeg(data.routeCoordinates.slice(returnStart), returnTone));
        } else {
          estimatedLayers.push(...drawLeg(data.routeCoordinates, forwardTone));
        }
      }

      markersRef.current = [];

      const markerByCheckpoint: any[] = [];

      data.checkpoints.forEach((cp, idx) => {
        const isCurrent = idx === activeCheckpointIndex;
        const isCompleted = cp.status === 'COMPLETED';
        const isReturn = Boolean(cp.isReturn);

        let badgeHtml = '';
        if (cp.kind === 'ORIGIN' && !isReturn) {
          badgeHtml = `
            <div class="flex items-center justify-center w-9 h-9 rounded-full bg-emerald-600 text-white shadow-lg border-2 border-white">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
            </div>`;
        } else if (isReturn && cp.kind === 'ORIGIN') {
          badgeHtml = `
            <div class="flex items-center justify-center w-9 h-9 rounded-full bg-amber-600 text-white shadow-lg border-2 border-white">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
            </div>`;
        } else if (cp.kind === 'DESTINATION') {
          badgeHtml = `
            <div class="flex items-center justify-center w-9 h-9 rounded-full ${isCompleted ? 'bg-emerald-700' : 'bg-amber-600'} text-white shadow-lg border-2 border-white">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
            </div>`;
        } else if (isCurrent) {
          badgeHtml = `
            <div class="relative flex items-center justify-center">
              <span class="absolute w-12 h-12 rounded-full ${isReturn ? 'bg-amber-400' : 'bg-emerald-400'} opacity-75 animate-ping"></span>
              <div class="relative flex items-center justify-center w-10 h-10 rounded-full ${isReturn ? 'bg-amber-600' : 'bg-emerald-600'} text-white shadow-xl border-2 border-white">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>
              </div>
            </div>`;
        } else {
          badgeHtml = `
            <div class="flex items-center justify-center w-7 h-7 rounded-full ${isCompleted ? (isReturn ? 'bg-amber-500' : 'bg-emerald-500') : 'bg-slate-300'} text-white shadow border-2 border-white">
              <span class="text-xs font-bold">${idx + 1}</span>
            </div>`;
        }

        const icon = L.divIcon({
          className: 'tracking-marker',
          html: badgeHtml,
          iconSize: [40, 40],
          iconAnchor: [20, 20],
        });

        const marker = L.marker([cp.lat, cp.lng], { icon }).addTo(map);

        marker.bindPopup(`
          <div style="font-family: inherit; font-size: 13px; line-height: 1.4; padding: 2px;">
            <p style="font-weight: 700; color: var(--app-dblue, #1F4E79); margin: 0 0 4px 0;">${cp.title}</p>
            <p style="color: var(--app-muted, #64748b); margin: 0 0 4px 0; font-size: 11px;">📍 ${cp.locationName}</p>
            <p style="color: var(--app-ink, var(--foreground, #0f172a)); margin: 0 0 4px 0;">${cp.description}</p>
            <span style="font-size: 10px; color: var(--app-pgreen, #2E8B57); font-weight: 600;">🕒 ${cp.time}</span>
          </div>
        `);

        marker.on('click', () => {
          if (onSelectCheckpoint) onSelectCheckpoint(idx);
        });

        markersRef.current.push(marker);
        markerByCheckpoint[idx] = marker;
      });

      if (data.routeCoordinates.length > 0) {
        const bounds = L.latLngBounds(data.routeCoordinates.map(([lat, lng]) => [lat, lng]));
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 11 });
      }

      mapInstanceRef.current = map;

      // Đường bộ thật từ Goong Directions: thay các đoạn nối thẳng bằng polyline theo đường đi.
      const forwardStart = data.routeCoordinates[0];
      const destIndex = data.checkpoints.findIndex((cp) => cp.kind === 'DESTINATION');
      const forwardEnd = data.routeCoordinates[destIndex >= 0 ? destIndex : data.routeCoordinates.length - 1];

      if (!forwardStart || !forwardEnd) return;

      try {
        const query = `origin=${forwardStart[0]},${forwardStart[1]}&destination=${forwardEnd[0]},${forwardEnd[1]}&vehicle=car`;
        const res = await fetch(`/api/maps/directions?${query}`);
        const payload = res.ok ? await res.json() : null;
        const points = payload?.route?.points;
        if (!isMounted || !Array.isArray(points) || points.length < 2) return;

        const distanceKm = Number(payload?.route?.distanceMeters) / 1000;
        const minutes = Number(payload?.route?.durationSeconds) / 60;
        if (Number.isFinite(distanceKm) && distanceKm > 0) {
          setRouteMeta({ km: Math.round(distanceKm), minutes: Math.round(minutes) });
        }

        estimatedLayers.forEach((layer) => {
          if (map.hasLayer(layer)) map.removeLayer(layer);
        });

        drawLeg(points, forwardTone);

        if (hasReturnLeg) {
          drawLeg([...points].reverse(), returnTone);
        }

        // Đặt mốc trung chuyển và bưu cục phát lên đúng đường đi thay vì toạ độ ước lượng.
        data.checkpoints.forEach((cp, idx) => {
          if (cp.isReturn) return;
          if (cp.kind !== 'HUB' && cp.kind !== 'LOCAL_POST') return;
          const fraction = cp.kind === 'HUB' ? 0.45 : 0.8;
          const [lat, lng] = pointAtFraction(points, fraction);
          markerByCheckpoint[idx]?.setLatLng([lat, lng]);
        });

        setRouteSource('directions');
      } catch {
        // Giữ nguyên đường nối thẳng nếu Goong Directions lỗi hoặc chưa có key.
      }
    }

    initMap();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [data, resolvedMaptilesKey]);

  useEffect(() => {
    if (!mapInstanceRef.current || !data.routeCoordinates[activeCheckpointIndex]) return;
    const target = data.routeCoordinates[activeCheckpointIndex];
    mapInstanceRef.current.flyTo(target, Math.max(mapInstanceRef.current.getZoom(), 8), {
      duration: 1.2,
    });
    if (markersRef.current[activeCheckpointIndex]) {
      markersRef.current[activeCheckpointIndex].openPopup();
    }
  }, [activeCheckpointIndex, data.routeCoordinates]);

  return (
    <div className="relative w-full h-full min-h-[360px] rounded-2xl overflow-hidden shadow-inner border border-slate-100">
      <div ref={mapContainerRef} className="w-full h-full" style={{ minHeight: '360px' }} />
      <div className="absolute top-3 left-3 z-[400] bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm border border-slate-200/60 text-[0.6875rem] font-bold text-slate-700 flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        {routeSource === 'directions' ? 'Lộ trình theo Goong Directions' : 'Lộ trình dự kiến'}
        {routeSource === 'directions' && routeMeta ? ` · ${routeMeta.km} km · ${routeMeta.minutes} phút` : ''}
      </div>
    </div>
  );
}
