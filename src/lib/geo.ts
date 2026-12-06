export const EARTH_RADIUS_M = 6_371_000;
export const MAX_PREDICT_SECONDS = 120;
export const KM_PER_NM = 1.852;

export type LatLon = { lat: number; lon: number };

const rad = (degrees: number) => (degrees * Math.PI) / 180;
const deg = (radians: number) => (radians * 180) / Math.PI;

export function destinationPoint(
  lat: number,
  lon: number,
  distanceM: number,
  headingDeg: number,
): LatLon {
  if (distanceM <= 0) return { lat, lon };
  const angular = distanceM / EARTH_RADIUS_M;
  const bearing = rad(headingDeg);
  const lat1 = rad(lat);
  const lon1 = rad(lon);

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angular) +
      Math.cos(lat1) * Math.sin(angular) * Math.cos(bearing),
  );
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angular) * Math.cos(lat1),
      Math.cos(angular) - Math.sin(lat1) * Math.sin(lat2),
    );

  return { lat: deg(lat2), lon: ((deg(lon2) + 540) % 360) - 180 };
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * (EARTH_RADIUS_M / 1000) * Math.asin(Math.sqrt(a));
}

/** A closed GeoJSON ring approximating a circle on the ground. */
export function circleRing(
  lat: number,
  lon: number,
  radiusKm: number,
  points = 96,
): [number, number][] {
  const ring: [number, number][] = [];
  for (let i = 0; i <= points; i += 1) {
    const bearing = (i / points) * 360;
    const p = destinationPoint(lat, lon, radiusKm * 1000, bearing);
    ring.push([p.lon, p.lat]);
  }
  return ring;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
