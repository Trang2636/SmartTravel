import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import type { Activity } from '../types/travel';
import { formatVND } from '../utils/format';

interface ItineraryMapProps {
  activities: Activity[];
  selectedActivityId: string | null;
  onSelectActivity: (id: string) => void;
  centerLng: number;
  centerLat: number;
}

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

  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [centerLng, centerLat],
      zoom: 12.5,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    mapRef.current = map;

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

    activities.forEach((act, idx) => {
      const isSelected = act.id === selectedActivityId;

      const el = document.createElement('button');
      el.type = 'button';
      el.className = `flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-xs font-bold shadow-md transition-transform ${
        isSelected
          ? 'scale-125 bg-[#0F172A] text-white ring-4 ring-[#EC4899]/30'
          : 'bg-[#EC4899] text-white hover:scale-110'
      }`;
      el.textContent = String(idx + 1);
      el.title = act.title;
      el.onclick = () => onSelectActivity(act.id);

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
        marker.togglePopup();
        map.flyTo({ center: [act.lng, act.lat], zoom: 13.5, duration: 500 });
      }

      markersRef.current.push(marker);
    });
  }, [activities, selectedActivityId, onSelectActivity]);

  return (
    <div className="relative h-full min-h-[360px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
      <div ref={containerRef} className="h-full w-full" />
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-600 shadow-sm backdrop-blur-sm">
        Bản đồ MapLibre GL JS • OpenFreeMap
      </div>
    </div>
  );
}
