"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapInstance, Marker as MarkerInstance } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { loadMapLibre } from "@/lib/maplibre";
import { LocateFixed, MapPin } from "lucide-react";
import { btnGhost } from "@/lib/ui";

// بسيون، الغربية
const DEFAULT_CENTER: [number, number] = [30.8164, 30.9397];

type Point = { lat: number; lng: number };

/** اختيار موقع على الخريطة. بيبعت latitude و longitude ضمن الـ form اللي هو جواه. */
export function LocationPicker() {
  const root = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const place = useRef<((p: Point, fly?: boolean) => void) | null>(null);
  const [point, setPoint] = useState<Point | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let map: MapInstance | null = null;
    let marker: MarkerInstance | null = null;
    let cancelled = false;
    const form = root.current?.closest("form") ?? null;
    const onReset = () => {
      marker?.remove();
      marker = null;
      setPoint(null);
    };
    form?.addEventListener("reset", onReset);

    loadMapLibre()
      .then(({ Map, Marker, NavigationControl }) => {
        if (cancelled || !container.current) return;
        const m = new Map({
          container: container.current,
          center: DEFAULT_CENTER,
          zoom: 13,
          style: {
            version: 8,
            sources: {
              osm: {
                type: "raster",
                tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
                tileSize: 256,
                attribution: "© OpenStreetMap contributors",
              },
            },
            layers: [{ id: "osm", type: "raster", source: "osm" }],
          },
        });
        map = m;
        m.addControl(new NavigationControl(), "top-left");
        const save = (lng: number, lat: number) =>
          setPoint({ lat: Number(lat.toFixed(7)), lng: Number(lng.toFixed(7)) });
        place.current = (p, fly) => {
          if (!marker) {
            const created = new Marker({ color: "#0f766e", draggable: true }).setLngLat([p.lng, p.lat]).addTo(m);
            created.on("dragend", () => {
              const { lng, lat } = created.getLngLat().wrap();
              save(lng, lat);
            });
            marker = created;
          } else {
            marker.setLngLat([p.lng, p.lat]);
          }
          save(p.lng, p.lat);
          if (fly) m.flyTo({ center: [p.lng, p.lat], zoom: 16 });
        };
        m.on("click", (e) => {
          const { lng, lat } = e.lngLat.wrap();
          place.current?.({ lat, lng });
        });
      })
      .catch(() => {
        if (!cancelled) setError("تعذّر تحميل الخريطة، اتأكد من الإنترنت.");
      });

    return () => {
      cancelled = true;
      place.current = null;
      form?.removeEventListener("reset", onReset);
      map?.remove();
    };
  }, []);

  function locate() {
    setError(null);
    if (!navigator.geolocation) return setError("المتصفح مش بيدعم تحديد الموقع");
    navigator.geolocation.getCurrentPosition(
      (pos) => place.current?.({ lat: pos.coords.latitude, lng: pos.coords.longitude }, true),
      () => setError("ما قدرناش نوصل لموقعك. اسمح بالموقع أو اختاره من الخريطة."),
    );
  }

  return (
    <div ref={root} className="space-y-2">
      <p className="text-sm font-semibold">موقع الفرع على الخريطة</p>
      <div ref={container} className="h-72 w-full overflow-hidden rounded-2xl border border-border" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <MapPin className="h-4 w-4" aria-hidden />
          {point ? (
            <span>تم التحديد: <span dir="ltr">{point.lat}, {point.lng}</span></span>
          ) : "اضغط على المكان في الخريطة، وتقدر تسحب العلامة"}
        </p>
        <button type="button" className={btnGhost} onClick={locate}>
          <LocateFixed className="h-4 w-4" aria-hidden /> موقعي الحالي
        </button>
      </div>
      {/* مخفيين لكن required، عشان الفورم ما يتبعتش من غير موقع */}
      <input name="latitude" required value={point?.lat ?? ""} onChange={() => undefined} tabIndex={-1} aria-label="خط العرض" className="pointer-events-none block h-0 w-full opacity-0" />
      <input name="longitude" required value={point?.lng ?? ""} onChange={() => undefined} tabIndex={-1} aria-label="خط الطول" className="pointer-events-none block h-0 w-full opacity-0" />
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
