"use client";

import { useEffect, useRef, useState } from "react";
import type {
  Map as MLMap,
  Marker as MLMarker,
  GeoJSONSource,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  MAP_STYLE,
  MAP_STYLE_FALLBACK,
  LAGOS_CENTER,
  GeoPoint,
} from "@/lib/express/geo";

type MapLib = typeof import("maplibre-gl");
type Which = "pickup" | "dropoff";

interface Props {
  pickup?: GeoPoint | null;
  dropoff?: GeoPoint | null;
  /** Road line as [lng, lat] pairs. */
  route?: [number, number][] | null;
  /** When set, tapping the map (or dragging that pin) calls onPick for that point. */
  pickable?: Which | null;
  onPick?: (which: Which, p: GeoPoint) => void;
  /** Tailwind height classes. */
  className?: string;
}

function pinElement(color: string, label: string) {
  const el = document.createElement("div");
  el.title = label;
  el.style.cssText = `width:20px;height:20px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.55);`;
  return el;
}

export default function MapView({
  pickup,
  dropoff,
  route,
  pickable,
  onPick,
  className = "h-52",
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const libRef = useRef<MapLib | null>(null);
  const markersRef = useRef<Partial<Record<Which, MLMarker>>>({});
  const routeRef = useRef<[number, number][] | null>(null);
  const pickRef = useRef({ pickable, onPick });
  pickRef.current = { pickable, onPick };
  routeRef.current = route ?? null;

  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [slow, setSlow] = useState(false);
  const [debugText, setDebugText] = useState("");
  const errCount = useRef(0);

  const applyRoute = () => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const path = routeRef.current;
    const data = {
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates: path ?? [] },
    };
    const src = map.getSource("route") as GeoJSONSource | undefined;
    if (src) {
      src.setData(data as never);
    } else if (path && path.length > 1) {
      map.addSource("route", { type: "geojson", data: data as never });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#ff3038",
          "line-width": 4,
          "line-opacity": 0.85,
        },
      });
    }
  };

  // Create the map once (maplibre-gl needs `window`, so it's loaded on the client only).
  useEffect(() => {
    let cancelled = false;
    let map: MLMap | null = null;
    let debugTimer: ReturnType<typeof setInterval> | undefined;

    (async () => {
      try {
        const lib = await import("maplibre-gl");
        if (cancelled || !containerRef.current) return;
        libRef.current = lib;
        // Turbopack moves the library's files, so MapLibre can't find its worker by
        // itself ("Worker failed to load"). We host a copy in /public instead.
        // The version in the query string avoids a stale cached worker after upgrades.
        lib.setWorkerUrl(`/maplibre-gl-worker.mjs?v=${lib.getVersion()}`);
        map = new lib.Map({
          container: containerRef.current,
          style: MAP_STYLE,
          center: LAGOS_CENTER,
          zoom: 10.5,
          attributionControl: { compact: true },
        });
        mapRef.current = map;

        // If the Dark style can't load, fall back to the maintained Liberty style once.
        let triedFallback = false;
        map.on("error", (e) => {
          errCount.current += 1;
          console.warn(
            "[map]",
            (e as unknown as { error?: { message?: string } }).error?.message ??
              e,
          );
          // Only fall back when the style itself failed (not a single tile or glyph).
          const ev = e as { tile?: unknown; sourceId?: unknown };
          const isResourceError = !!ev.tile || !!ev.sourceId;
          if (
            map &&
            !isResourceError &&
            !map.isStyleLoaded() &&
            !triedFallback
          ) {
            triedFallback = true;
            map.setStyle(MAP_STYLE_FALLBACK);
          }
        });
        map.on("load", () => setReady(true));
        map.on("style.load", applyRoute);
        map.on("click", (e) => {
          const { pickable: which, onPick: cb } = pickRef.current;
          if (which && cb) cb(which, { lat: e.lngLat.lat, lng: e.lngLat.lng });
        });

        // Add ?mapdebug=1 to the page URL to see the map's size and load state on screen.
        if (new URLSearchParams(window.location.search).has("mapdebug")) {
          debugTimer = setInterval(() => {
            if (!map) return;
            const c = map.getContainer();
            setDebugText(
              `${c.clientWidth}x${c.clientHeight}px · loaded:${map.loaded()} · style:${map.isStyleLoaded()} · zoom:${map.getZoom().toFixed(1)} · errors:${errCount.current}`,
            );
          }, 1000);
        }
      } catch (err) {
        console.warn("[map] failed to start", err);
        if (!cancelled) setFailed(true);
      }
    })();

    const slowTimer = setTimeout(() => setSlow(true), 10000);

    return () => {
      cancelled = true;
      clearTimeout(slowTimer);
      clearInterval(debugTimer);
      markersRef.current = {};
      map?.remove();
      mapRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pins
  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!ready || !map || !lib) return;

    const sync = (
      which: Which,
      p: GeoPoint | null | undefined,
      color: string,
      label: string,
    ) => {
      const existing = markersRef.current[which];
      if (!p) {
        existing?.remove();
        delete markersRef.current[which];
        return;
      }
      if (existing) {
        existing.setLngLat([p.lng, p.lat]);
        existing.setDraggable(pickable === which);
        return;
      }
      const marker = new lib.Marker({
        element: pinElement(color, label),
        draggable: pickable === which,
      })
        .setLngLat([p.lng, p.lat])
        .addTo(map);
      marker.on("dragend", () => {
        const ll = marker.getLngLat();
        pickRef.current.onPick?.(which, { lat: ll.lat, lng: ll.lng });
      });
      markersRef.current[which] = marker;
    };

    sync("pickup", pickup, "#22c55e", "Pickup");
    sync("dropoff", dropoff, "#ff2d2d", "Drop-off");
    markersRef.current.pickup?.setDraggable(pickable === "pickup");
    markersRef.current.dropoff?.setDraggable(pickable === "dropoff");
    map.getCanvas().style.cursor = pickable ? "crosshair" : "";
  }, [ready, pickup, dropoff, pickable]);

  // Fit the view to whatever is set
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    if (pickup && dropoff) {
      map.fitBounds(
        [
          [
            Math.min(pickup.lng, dropoff.lng),
            Math.min(pickup.lat, dropoff.lat),
          ],
          [
            Math.max(pickup.lng, dropoff.lng),
            Math.max(pickup.lat, dropoff.lat),
          ],
        ],
        { padding: 56, maxZoom: 15, duration: 400 },
      );
    } else if (pickup || dropoff) {
      const p = (pickup ?? dropoff) as GeoPoint;
      map.easeTo({ center: [p.lng, p.lat], zoom: 14, duration: 400 });
    }
  }, [ready, pickup, dropoff]);

  // Road line
  useEffect(() => {
    if (ready) applyRoute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, route]);

  if (failed) {
    return (
      <div
        className={`${className} flex items-center justify-center rounded-2xl border border-[#222] bg-[#111] text-[12px] text-[#555]`}
      >
        The map couldn't load. You can still type the address.
      </div>
    );
  }

  return (
    <div
      className={`${className} relative w-full overflow-hidden rounded-2xl border border-[#222] bg-[#111]`}
    >
      {/* Inline style on purpose: MapLibre's stylesheet sets position:relative on its
          container, which would beat Tailwind's `absolute inset-0` and collapse it to 0 height. */}
      <div
        ref={containerRef}
        style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
      />
      {debugText && (
        <div className="absolute left-2 top-2 z-10 rounded bg-black/70 px-2 py-1 font-mono text-[10px] text-green-300">
          {debugText}
        </div>
      )}
      {slow && !ready && (
        <div className="absolute inset-x-2 bottom-8 rounded-lg bg-black/70 px-3 py-2 text-[11px] text-amber-300">
          The map is taking a while to load. Check your connection. You can
          still type the address.
        </div>
      )}
    </div>
  );
}
