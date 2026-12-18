"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapInstance } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { loadMapLibre } from "@/lib/maplibre";
import type { Branch } from "@/lib/api";
import { cn } from "@/lib/utils";

// Bassioun, Gharbia
const DEFAULT_CENTER: [number, number] = [30.8164, 30.9397];

export default function BranchMap({
  branches,
  userLocation,
  heightClass = "h-[28rem]",
  zoom = 12,
}: {
  branches: Branch[];
  userLocation?: { lat: number; lng: number } | null;
  heightClass?: string;
  zoom?: number;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let map: MapInstance | null = null;
    let cancelled = false;
    loadMapLibre()
      .then(({ Map, Marker, Popup }) => {
        if (cancelled || !container.current) return;
        const first = branches[0];
        const center: [number, number] = userLocation
          ? [userLocation.lng, userLocation.lat]
          : first
            ? [Number(first.longitude), Number(first.latitude)]
            : DEFAULT_CENTER;

        map = new Map({
          container: container.current,
          center,
          zoom,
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

        if (userLocation) {
          const meLabel = document.createElement("span");
          meLabel.textContent = "موقعك الحالي";
          meLabel.style.fontWeight = "700";
          new Marker({ color: "#d97706" })
            .setLngLat([userLocation.lng, userLocation.lat])
            .setPopup(new Popup().setDOMContent(meLabel))
            .addTo(map);
        }

        for (const b of branches) {
          const wrap = document.createElement("div");
          wrap.style.display = "flex";
          wrap.style.flexDirection = "column";
          wrap.style.gap = "4px";
          wrap.style.fontFamily = "inherit";

          const link = document.createElement("a");
          link.href = `/branches/${b.id}`;
          link.textContent = b.nameAr;
          link.style.color = "#1e3a5f";
          link.style.fontWeight = "700";
          wrap.appendChild(link);

          if (b.averageRating && b.reviewsCount) {
            const meta = document.createElement("span");
            meta.textContent = `★ ${b.averageRating.toFixed(1)} (${b.reviewsCount})`;
            meta.style.fontSize = "12px";
            meta.style.color = "#5e6472";
            wrap.appendChild(meta);
          }

          new Marker({ color: b.verificationStatus === "verified" ? "#047857" : "#64748b" })
            .setLngLat([Number(b.longitude), Number(b.latitude)])
            .setPopup(new Popup().setDOMContent(wrap))
            .addTo(map);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [branches, userLocation, zoom]);

  if (failed) return <p className="text-sm text-destructive">تعذّر تحميل الخريطة.</p>;
  return <div ref={container} className={cn("w-full overflow-hidden rounded-2xl border border-border", heightClass)} />;
}
