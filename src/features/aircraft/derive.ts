import { destinationPoint, haversineKm, MAX_PREDICT_SECONDS } from "@/lib/geo";
import type { DerivedAircraft, Settings, Snapshot } from "./types";

export function deriveAircraft(
  snapshot: Snapshot | null,
  settings: Settings,
  nowSeconds: number,
): DerivedAircraft[] {
  if (!snapshot) return [];

  return snapshot.aircraft
    .map((aircraft) => {
      const ageSeconds = Math.max(0, nowSeconds - aircraft.lastSeen);
      const predicted =
        ageSeconds <= MAX_PREDICT_SECONDS
          ? destinationPoint(
              aircraft.latitude,
              aircraft.longitude,
              (aircraft.groundSpeedMps ?? 0) * ageSeconds,
              aircraft.headingDeg ?? 0,
            )
          : { lat: aircraft.latitude, lon: aircraft.longitude };

      return {
        ...aircraft,
        predictedLat: predicted.lat,
        predictedLon: predicted.lon,
        distanceKm: haversineKm(
          settings.latitude,
          settings.longitude,
          predicted.lat,
          predicted.lon,
        ),
        ageSeconds,
      };
    })
    .filter(
      (aircraft) =>
        aircraft.ageSeconds <= MAX_PREDICT_SECONDS &&
        aircraft.distanceKm <= settings.radiusKm,
    )
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export function nearest(
  aircraft: DerivedAircraft[],
  limit = 5,
): DerivedAircraft[] {
  return aircraft.slice(0, limit);
}
