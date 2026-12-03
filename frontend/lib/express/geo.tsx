// Map + address helpers for DezenExpress.
//   Map tiles:  OpenFreeMap (free, no key, no request limits)  https://openfreemap.org
//   Search / reverse geocode / routing:  Geoapify free plan   https://www.geoapify.com
// Set NEXT_PUBLIC_GEOAPIFY_KEY (and restrict that key to your domains in the Geoapify
// dashboard — browser keys are public). Without it the map and the pin still work;
// only address search, "address from pin" and road distance are unavailable.

export const MAP_STYLE = "https://tiles.openfreemap.org/styles/dark";
export const MAP_STYLE_FALLBACK =
  "https://tiles.openfreemap.org/styles/liberty";

/** [lng, lat] — Lagos */
export const LAGOS_CENTER: [number, number] = [3.3792, 6.5244];

const GEO_KEY = process.env.NEXT_PUBLIC_GEOAPIFY_KEY ?? "";
export const hasGeoKey = GEO_KEY.length > 0;

export interface GeoPoint {
  lat: number;
  lng: number;
}

/** An address the customer typed or picked, with coordinates when known. */
export interface Place {
  address: string;
  lat?: number;
  lng?: number;
  /** Landmark or directions for the rider, e.g. "opposite First Bank, yellow gate". */
  label?: string;
  /** True when the customer typed the address themselves (we never overwrite their words). */
  typed?: boolean;
}

export interface PlaceResult {
  address: string;
  lat: number;
  lng: number;
}

export interface RouteResult {
  distanceKm: number;
  durationMin: number;
  /** [lng, lat] pairs */
  path: [number, number][];
}

export function hasCoords(
  p?: { lat?: number; lng?: number } | null,
): p is GeoPoint {
  return !!p && Number.isFinite(p.lat) && Number.isFinite(p.lng);
}

/** Address suggestions as the customer types (Nigeria only, biased to `bias`). */
export async function searchPlaces(
  text: string,
  bias?: GeoPoint,
  signal?: AbortSignal,
): Promise<PlaceResult[]> {
  if (!hasGeoKey || text.trim().length < 3) return [];
  const b = bias ?? { lat: LAGOS_CENTER[1], lng: LAGOS_CENTER[0] };
  const url =
    `https://api.geoapify.com/v1/geocode/autocomplete` +
    `?text=${encodeURIComponent(text.trim())}` +
    `&filter=countrycode:ng&bias=proximity:${b.lng},${b.lat}` +
    `&limit=5&lang=en&apiKey=${GEO_KEY}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Address search failed (${res.status})`);
  const data = await res.json();
  const out: PlaceResult[] = [];
  for (const f of data?.features ?? []) {
    const p = f.properties ?? {};
    const c = f.geometry?.coordinates;
    const lat = Number(p.lat ?? c?.[1]);
    const lng = Number(p.lon ?? c?.[0]);
    const address: string =
      p.formatted ??
      [p.address_line1, p.address_line2].filter(Boolean).join(", ");
    if (address && Number.isFinite(lat) && Number.isFinite(lng)) {
      out.push({ address, lat, lng });
    }
  }
  return out;
}

/** The address nearest a map point, or null if unknown / no key. */
export async function reverseGeocode(
  p: GeoPoint,
  signal?: AbortSignal,
): Promise<string | null> {
  if (!hasGeoKey) return null;
  const url =
    `https://api.geoapify.com/v1/geocode/reverse` +
    `?lat=${p.lat}&lon=${p.lng}&lang=en&apiKey=${GEO_KEY}`;
  const res = await fetch(url, { signal });
  if (!res.ok) return null;
  const data = await res.json();
  const props = data?.features?.[0]?.properties;
  return props?.formatted ?? null;
}

/** Driving distance, time and line between two points (1 Geoapify credit). */
export async function getRoute(
  a: GeoPoint,
  b: GeoPoint,
  signal?: AbortSignal,
): Promise<RouteResult | null> {
  if (!hasGeoKey) return null;
  const url =
    `https://api.geoapify.com/v1/routing` +
    `?waypoints=${a.lat},${a.lng}|${b.lat},${b.lng}&mode=drive&apiKey=${GEO_KEY}`;
  const res = await fetch(url, { signal });
  if (!res.ok) return null;
  const data = await res.json();
  const feat = data?.features?.[0];
  const props = feat?.properties;
  if (!props || !Number.isFinite(props.distance)) return null;

  const g = feat.geometry;
  const lines: [number, number][][] =
    g?.type === "MultiLineString"
      ? g.coordinates
      : g?.type === "LineString"
        ? [g.coordinates]
        : [];
  return {
    distanceKm: Math.round((props.distance / 1000) * 10) / 10,
    durationMin: Math.max(1, Math.round((props.time ?? 0) / 60)),
    path: lines.flat(),
  };
}

/** Straight-line distance in km (used as a rough fallback when routing isn't available). */
export function haversineKm(a: GeoPoint, b: GeoPoint): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

/** Opens turn-by-turn directions in the rider's own Google Maps app (free). */
export function googleMapsDirectionsUrl(a: {
  address: string;
  lat?: number;
  lng?: number;
}): string {
  const dest = hasCoords(a)
    ? `${a.lat},${a.lng}`
    : encodeURIComponent(a.address);
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`;
}

/** Coordinates of an address, or null when it has none. */
export function toPoint(
  a?: { lat?: number; lng?: number } | null,
): GeoPoint | null {
  return hasCoords(a) ? { lat: a.lat, lng: a.lng } : null;
}

/** The address shape the booking API takes: text, plus lat/lng when we have them. */
export function toBookingAddress(p: Place): {
  address: string;
  lat?: number;
  lng?: number;
  label?: string;
} {
  const out: { address: string; lat?: number; lng?: number; label?: string } = {
    address: p.address.trim(),
  };
  if (hasCoords(p)) {
    out.lat = p.lat;
    out.lng = p.lng;
  }
  const label = p.label?.trim();
  if (label) out.label = label;
  return out;
}
