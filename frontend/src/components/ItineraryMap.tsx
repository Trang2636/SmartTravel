import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Activity } from '../types/travel';
import { formatVND } from '../utils/format';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

interface ItineraryMapProps {
  activities: Activity[];
  selectedActivityId: string | null;
  onSelectActivity: (id: string) => void;
  centerLng: number;
  centerLat: number;
}

const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

export function ItineraryMap({
  activities,
  selectedActivityId,
  onSelectActivity,
  centerLng,
  centerLat,
}: ItineraryMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [mapError, setMapError] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    setMapError(false);

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: OPENFREEMAP_STYLE,
        center: [centerLng, centerLat],
        zoom: 12.5,
      });

      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      map.on('load', () => {
        map.resize();
      });
      map.on('error', () => {
        // Keep map usable even if a tile request fails transiently
      });
      mapRef.current = map;
    } catch {
      setMapError(true);
      return;
    }

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [centerLng, centerLat]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (activities.length === 0) {
      map.flyTo({ center: [centerLng, centerLat], zoom: 12, duration: 400 });
      return;
    }

    const bounds = new maplibregl.LngLatBounds();

    activities.forEach((act, idx) => {
      const isSelected = act.id === selectedActivityId;
      bounds.extend([act.lng, act.lat]);

      const el = document.createElement('button');
      el.type = 'button';
      el.className = `flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-xs font-bold shadow-md transition-transform ${
        isSelected
          ? 'scale-125 bg-[#0F172A] text-white ring-4 ring-[#EC4899]/30'
          : 'bg-[#EC4899] text-white hover:scale-110'
      }`;
      el.textContent = String(idx + 1);
      el.title = act.title;
      el.onclick = (ev) => {
        ev.stopPropagation();
        onSelectActivity(act.id);
      };

      const popup = new maplibregl.Popup({ offset: 20, closeButton: true }).setHTML(
        `<div style="font-family:Inter,sans-serif;min-width:190px;padding:2px">
          <div style="font-size:11px;font-weight:600;color:#EC4899">${act.time}</div>
          <div style="font-size:13px;font-weight:700;color:#0F172A;margin-top:2px">${act.title}</div>
          <div style="font-size:11px;color:#475569;margin-top:2px">${act.address}</div>
          <div style="font-size:12px;font-weight:600;color:#0F172A;margin-top:6px">Chi phí: ${
            act.cost === 0 ? 'Miễn phí' : formatVND(act.cost)
          }</div>
        </div>`
      );

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([act.lng, act.lat])
        .setPopup(popup)
        .addTo(map);

      if (isSelected) {
        if (!popup.isOpen()) {
          marker.togglePopup();
        }
        map.flyTo({ center: [act.lng, act.lat], zoom: 14, duration: 500 });
      }

      markersRef.current.push(marker);
    });

    if (!selectedActivityId || !activities.some((a) => a.id === selectedActivityId)) {
      if (activities.length === 1) {
        map.flyTo({ center: [activities[0].lng, activities[0].lat], zoom: 13, duration: 500 });
      } else {
        map.fitBounds(bounds, { padding: 55, maxZoom: 14, duration: 500 });
      }
    }
  }, [activities, selectedActivityId, onSelectActivity, centerLng, centerLat]);

  return (
    <div className="relative h-full min-h-[360px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
      {mapError ? (
        <div className="flex h-full flex-col items-center justify-center p-6 text-center text-xs text-slate-500">
          <p className="font-semibold text-[#0F172A]">Không thể khởi tạo bản đồ WebGL</p>
          <p className="mt-1">Vui lòng kiểm tra trình duyệt có hỗ trợ WebGL và kết nối OpenFreeMap.</p>
        </div>
      ) : (
        <div ref={containerRef} className="h-full min-h-[360px] w-full" />
      )}
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-sm backdrop-blur-sm">
        MapLibre GL JS • OpenFreeMap (hiển thị vị trí, không định tuyến/geocoding)
      </div>
    </div>
  );
}
