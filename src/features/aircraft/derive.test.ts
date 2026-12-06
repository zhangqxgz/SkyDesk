import { describe, expect, it } from "vitest";
import { deriveAircraft, nearest } from "./derive";
import { defaultSettings } from "./mock";
import type { Snapshot } from "./types";

const NOW = 1_800_000_000;

function snapshot(): Snapshot {
  return {
    aircraft: [
      {
        icao24: "aaa111",
        callsign: "CSN100",
        model: "B737-800",
        latitude: 23.1291,
        longitude: 113.35,
        altitudeM: 3000,
        groundSpeedMps: 200,
        headingDeg: 90,
        lastSeen: NOW - 10,
      },
      {
        icao24: "bbb222",
        callsign: "CES200",
        model: "A320",
        latitude: 23.6,
        longitude: 113.2644,
        altitudeM: 9000,
        groundSpeedMps: 240,
        headingDeg: 180,
        lastSeen: NOW - 2,
      },
      {
        icao24: "ccc333",
        callsign: "OLD300",
        latitude: 23.1291,
        longitude: 113.2644,
        altitudeM: 1000,
        groundSpeedMps: 100,
        headingDeg: 0,
        lastSeen: NOW - 121,
      },
    ],
    fetchedAt: Date.now(),
    dataAge: 20,
    stale: false,
    message: "success",
    source: "SkySpotter",
  };
}

describe("deriveAircraft", () => {
  it("filters by radius and by prediction age, then sorts by distance", () => {
    const result = deriveAircraft(snapshot(), defaultSettings, NOW);
    expect(result.map((item) => item.icao24)).toEqual(["aaa111"]);
    expect(result[0]?.distanceKm).toBeLessThan(20);
  });

  it("dead-reckons the aircraft along its heading", () => {
    const result = deriveAircraft(snapshot(), defaultSettings, NOW);
    const aircraft = result[0];
    expect(aircraft).toBeDefined();
    if (!aircraft) return;
    expect(aircraft.predictedLon).toBeGreaterThan(113.35);
    expect(aircraft.predictedLat).toBeCloseTo(23.1291, 2);
  });

  it("limits the list to the nearest N", () => {
    const result = deriveAircraft(
      { ...snapshot(), aircraft: snapshot().aircraft.slice(0, 2) },
      { ...defaultSettings, radiusKm: 100 },
      NOW,
    );
    expect(result).toHaveLength(2);
    expect(nearest(result, 1)).toHaveLength(1);
    expect(nearest(result, 1)[0]?.icao24).toBe("aaa111");
  });
});
