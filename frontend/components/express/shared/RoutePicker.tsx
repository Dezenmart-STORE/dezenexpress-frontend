"use client";

import { useEffect, useRef, useState } from "react";
import MapView from "./MapView";
import {
  Place,
  GeoPoint,
  PlaceResult,
  RouteResult,
  hasCoords,
  hasGeoKey,
  searchPlaces,
  reverseGeocode,
  getRoute,
  haversineKm,
} from "@/lib/express/geo";
import { LocateFixedIcon, RouteIcon } from "@/components/Icons";

type Which = "pickup" | "dropoff";

const inputCls =
  "w-full bg-[#1a1a1a] border border-[#222] rounded-xl pl-9 pr-4 py-3 text-[13px] text-[#e0e0e0] focus:border-[#ff2d2d] focus:outline-none placeholder:text-[#444]";
const landmarkCls =
  "w-full bg-[#141414] border border-[#222] rounded-xl px-4 py-2 text-[12px] text-[#e0e0e0] focus:border-[#ff2d2d] focus:outline-none placeholder:text-[#444]";

function LocationField({
  which,
  value,
  onChange,
  bias,
  pinning,
  onTogglePin,
  onRequestPin,
}: {
  which: Which;
  value: Place;
  onChange: (p: Place) => void;
  bias?: GeoPoint;
  pinning: boolean;
  onTogglePin: () => void;
  onRequestPin: () => void;
}) {
  const [items, setItems] = useState<PlaceResult[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [noMatch, setNoMatch] = useState(false);
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [showLandmark, setShowLandmark] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      abortRef.current?.abort();
    },
    [],
  );

  const handleText = (text: string) => {
    // Typing changes the address, so the old coordinates no longer match. We also
    // remember that these are the customer's own words, so a pin never overwrites them.
    onChange({ address: text, label: value.label, typed: true });
    setNote(null);
    setNoMatch(false);
    clearTimeout(timer.current);
    abortRef.current?.abort();
    if (!hasGeoKey || text.trim().length < 3) {
      setItems([]);
      setOpen(false);
      return;
    }
    timer.current = setTimeout(async () => {
      const ctl = new AbortController();
      abortRef.current = ctl;
      setSearching(true);
      try {
        const r = await searchPlaces(text, bias, ctl.signal);
        setItems(r);
        setNoMatch(r.length === 0);
        setOpen(true);
      } catch (e) {
        if ((e as Error).name !== "AbortError")
          setNote(
            "Address search isn't available right now. Keep what you typed and pin the exact spot on the map.",
          );
      } finally {
        setSearching(false);
      }
    }, 350);
  };

  const choose = (it: PlaceResult) => {
    onChange({
      address: it.address,
      lat: it.lat,
      lng: it.lng,
      label: value.label,
      typed: false,
    });
    setItems([]);
    setOpen(false);
    setNoMatch(false);
    setNote(null);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setNote("Your browser can't share your location. Search or pin instead.");
      return;
    }
    setLocating(true);
    setNote(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        let addr: string | null = null;
        try {
          addr = await reverseGeocode(p);
        } catch {}
        onChange({
          address:
            addr ??
            `Pinned location (${p.lat.toFixed(5)}, ${p.lng.toFixed(5)})`,
          lat: p.lat,
          lng: p.lng,
          label: value.label,
          typed: false,
        });
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setNote(
          err.code === 1
            ? "Location permission was denied. Allow it in your browser settings, or search or pin instead."
            : "Couldn't get your location. Search or pin instead.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const isPickup = which === "pickup";
  const hasAddress = value.address.trim().length > 0;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative">
        <span
          aria-hidden="true"
          className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full ${isPickup ? "bg-green-400" : "bg-[#ff2d2d]"}`}
        />
        <input
          value={value.address}
          onChange={(e) => handleText(e.target.value)}
          onFocus={() => (items.length > 0 || noMatch) && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder={
            isPickup ? "Pickup address..." : "Where to? Drop-off address..."
          }
          autoComplete="off"
          className={inputCls}
          aria-label={isPickup ? "Pickup address" : "Drop-off address"}
        />
        {searching && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 border-2 border-[#ff2d2d] border-t-transparent rounded-full animate-spin" />
        )}

        {open && items.length > 0 && (
          <ul className="absolute z-20 left-0 right-0 top-full mt-1 bg-[#161616] border border-[#2a2a2a] rounded-xl overflow-hidden shadow-2xl">
            {items.map((it, i) => (
              <li key={`${it.lat},${it.lng},${i}`}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    choose(it);
                  }}
                  className="w-full text-left px-4 py-2.5 text-[12px] text-[#ccc] bg-transparent border-none cursor-pointer hover:bg-white/5 border-b border-[#1e1e1e] last:border-b-0"
                >
                  {it.address}
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* The search found nothing: keep their words, pin the spot instead */}
        {open && noMatch && items.length === 0 && (
          <div className="absolute z-20 left-0 right-0 top-full mt-1 bg-[#161616] border border-[#2a2a2a] rounded-xl p-3 shadow-2xl">
            <p className="text-[12px] text-[#ccc]">
              No match for “{value.address.trim()}”.
            </p>
            <p className="text-[11px] text-[#777] mt-1">
              That's fine. Keep it as you typed it and pin the exact spot on the
              map so your rider can find it.
            </p>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                setOpen(false);
                onRequestPin();
              }}
              className="mt-2 px-3 py-1.5 bg-[#ff2d2d] text-white rounded-lg text-[11px] font-semibold border-none cursor-pointer hover:opacity-90"
            >
              Pin it on the map
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-[11px] text-[#aaa] cursor-pointer hover:border-[#444] disabled:opacity-40"
        >
          <LocateFixedIcon size={12} color="currentColor" />
          {locating ? "Locating…" : "Use my location"}
        </button>
        <button
          type="button"
          onClick={onTogglePin}
          className={`px-2.5 py-1 border rounded-lg text-[11px] cursor-pointer transition-all
            ${pinning ? "bg-[#ff2d2d]/10 border-[#ff2d2d]/40 text-[#ff2d2d]" : "bg-[#1a1a1a] border-[#2a2a2a] text-[#aaa] hover:border-[#444]"}`}
        >
          {pinning ? "Tap the map…" : "Pin on map"}
        </button>
        {hasCoords(value) ? (
          <span className="text-[10px] text-green-400">✓ Exact spot set</span>
        ) : hasAddress ? (
          <span className="text-[10px] text-[#555]">
            Pick a suggestion or pin the exact spot
          </span>
        ) : null}
      </div>

      {hasAddress &&
        (showLandmark || value.label ? (
          <input
            value={value.label ?? ""}
            onChange={(e) => onChange({ ...value, label: e.target.value })}
            placeholder="Landmark or directions, e.g. opposite First Bank, yellow gate"
            maxLength={120}
            className={landmarkCls}
            aria-label="Landmark or directions for the rider"
          />
        ) : (
          <button
            type="button"
            onClick={() => setShowLandmark(true)}
            className="self-start text-[11px] text-[#777] bg-transparent border-none cursor-pointer hover:text-[#aaa] p-0"
          >
            + Add a landmark for the rider
          </button>
        ))}

      {note && <p className="text-[11px] text-amber-400">{note}</p>}
    </div>
  );
}

export default function RoutePicker({
  pickup,
  dropoff,
  onPickupChange,
  onDropoffChange,
  onDistanceChange,
  mapClassName = "h-52",
}: {
  pickup: Place;
  dropoff: Place;
  onPickupChange: (p: Place) => void;
  onDropoffChange: (p: Place) => void;
  /** Road distance in km (or a rough straight-line estimate); null when it can't be known. */
  onDistanceChange?: (km: number | null) => void;
  mapClassName?: string;
}) {
  const [picking, setPicking] = useState<Which | null>(null);
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [distance, setDistance] = useState<{
    km: number;
    estimated: boolean;
    min?: number;
  } | null>(null);

  const distRef = useRef(onDistanceChange);
  distRef.current = onDistanceChange;

  const pickupPt: GeoPoint | null = hasCoords(pickup)
    ? { lat: pickup.lat, lng: pickup.lng }
    : null;
  const dropoffPt: GeoPoint | null = hasCoords(dropoff)
    ? { lat: dropoff.lat, lng: dropoff.lng }
    : null;

  // Road distance + line whenever both points are set
  useEffect(() => {
    if (!pickupPt || !dropoffPt) {
      setRoute(null);
      setDistance(null);
      distRef.current?.(null);
      return;
    }
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      let r: RouteResult | null = null;
      try {
        r = await getRoute(pickupPt, dropoffPt, ctl.signal);
      } catch {
        if (ctl.signal.aborted) return;
      }
      if (ctl.signal.aborted) return;
      if (r) {
        setRoute(r);
        setDistance({ km: r.distanceKm, estimated: false, min: r.durationMin });
        distRef.current?.(r.distanceKm);
      } else {
        const km = Math.round(haversineKm(pickupPt, dropoffPt) * 1.3 * 10) / 10;
        setRoute(null);
        setDistance({ km, estimated: true });
        distRef.current?.(km);
      }
    }, 400);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickup.lat, pickup.lng, dropoff.lat, dropoff.lng]);

  const handlePick = async (which: Which, p: GeoPoint) => {
    const set = which === "pickup" ? onPickupChange : onDropoffChange;
    const current = which === "pickup" ? pickup : dropoff;
    set({ ...current, lat: p.lat, lng: p.lng }); // move the pin at once

    // If the customer typed the address, keep their words: the pin gives the exact spot.
    if (current.typed && current.address.trim().length > 0) return;

    let addr: string | null = null;
    try {
      addr = await reverseGeocode(p);
    } catch {}
    set({
      ...current,
      address:
        addr ??
        (current.address ||
          `Pinned location (${p.lat.toFixed(5)}, ${p.lng.toFixed(5)})`),
      lat: p.lat,
      lng: p.lng,
      typed: false,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <MapView
        pickup={pickupPt}
        dropoff={dropoffPt}
        route={route?.path ?? null}
        pickable={picking}
        onPick={handlePick}
        className={mapClassName}
      />

      {picking && (
        <p className="text-[11px] text-[#ff3038]">
          Tap the map, or drag the {picking === "pickup" ? "green" : "red"} pin,
          to set the {picking === "pickup" ? "pickup" : "drop-off"} spot.
        </p>
      )}

      <LocationField
        which="pickup"
        value={pickup}
        onChange={onPickupChange}
        pinning={picking === "pickup"}
        onTogglePin={() =>
          setPicking((p) => (p === "pickup" ? null : "pickup"))
        }
        onRequestPin={() => setPicking("pickup")}
      />
      <LocationField
        which="dropoff"
        value={dropoff}
        onChange={onDropoffChange}
        bias={pickupPt ?? undefined}
        pinning={picking === "dropoff"}
        onTogglePin={() =>
          setPicking((p) => (p === "dropoff" ? null : "dropoff"))
        }
        onRequestPin={() => setPicking("dropoff")}
      />

      {distance && (
        <div className="flex items-center gap-2 px-3 py-2 bg-[#111] border border-[#2a2a2a] rounded-xl text-[12px] text-[#aaa]">
          <RouteIcon size={14} color="#ff3038" className="shrink-0" />
          <span>
            {distance.estimated ? "About " : ""}
            <strong className="text-[#e0e0e0]">{distance.km} km</strong>
            {distance.min
              ? ` · about ${distance.min} min by road`
              : " (straight-line estimate)"}
          </span>
        </div>
      )}

      {!hasGeoKey && (
        <p className="text-[10px] text-[#444]">
          Address suggestions are off (no map key set). You can still type
          addresses and pin them on the map.
        </p>
      )}
    </div>
  );
}
