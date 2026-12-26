import type { MindooDBAppGeoBox, MindooDBAppGeoPoint, MindooDBAppQueryGeoClause } from "./types";

/** Mean radius of the earth in meters. */
const EARTH_RADIUS = 6371008.8;
const RADIANS = Math.PI / 180;

/** Meters between two places, computed like the `geo` clause of a query does (on a sphere, at most 0.6 % off). */
export function distanceBetween(a: MindooDBAppGeoPoint, b: MindooDBAppGeoPoint): number {
  const lat = Math.sin(((b.lat - a.lat) * RADIANS) / 2);
  const lng = Math.sin(((b.lng - a.lng) * RADIANS) / 2);
  const h = lat * lat + Math.cos(a.lat * RADIANS) * Math.cos(b.lat * RADIANS) * lng * lng;
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Degrees eastward from one longitude to another, 0 up to 360. */
function eastward(from: number, to: number): number {
  const degrees = (to - from) % 360;
  return degrees < 0 ? degrees + 360 : degrees;
}

function boxContains(box: MindooDBAppGeoBox, point: MindooDBAppGeoPoint): boolean {
  if (point.lat < box.south || point.lat > box.north) return false;
  return box.east - box.west >= 360 || eastward(box.west, point.lng) <= eastward(box.west, box.east);
}

const isBetween = (value: unknown, from: number, to: number): value is number =>
  typeof value === "number" && value >= from && value <= to;

/**
 * For the test environment: null when a document is not at a place the clause
 * allows, otherwise its distance to the point (undefined without one).
 * `read` returns the value of a field.
 */
export function evaluateGeoClause(clause: MindooDBAppQueryGeoClause, read: (field: string) => unknown): { distance?: number } | null {
  const { around, within, fields = { lat: "lat", lng: "lng" } } = clause;
  if (!around && !within) {
    throw new Error("A geo clause needs a point (around) or a box (within).");
  }
  if (around && !(isBetween(around.lat, -90, 90) && Number.isFinite(around.lng))) {
    throw new Error("The point of a geo clause needs lat (-90 to 90) and lng in degrees.");
  }
  if (around?.radius !== undefined && !isBetween(around.radius, 0, Infinity)) {
    throw new Error("The radius of a geo clause is a number of meters, 0 or more.");
  }
  if (
    within &&
    !(isBetween(within.south, -90, 90) && isBetween(within.north, within.south, 90) && Number.isFinite(within.west) && Number.isFinite(within.east))
  ) {
    throw new Error("The box of a geo clause needs south, west, north and east in degrees, with south not above north.");
  }
  const [lat, lng] = [read(fields.lat), read(fields.lng)];
  if (!isBetween(lat, -90, 90) || !isBetween(lng, -180, 180)) return null;
  if (within && !boxContains(within, { lat, lng })) return null;
  if (!around) return {};
  const distance = distanceBetween(around, { lat, lng });
  return around.radius !== undefined && distance > around.radius ? null : { distance };
}
