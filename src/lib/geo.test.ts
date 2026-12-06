import { describe, expect, it } from "vitest";
import {
  circleRing,
  destinationPoint,
  haversineKm,
  MAX_PREDICT_SECONDS,
} from "./geo";

describe("geo", () => {
  it("moves east by the expected distance", () => {
    const point = destinationPoint(0, 0, 1000, 90);
    expect(point.lat).toBeCloseTo(0, 5);
    expect(point.lon).toBeCloseTo(0.008993, 4);
  });

  it("returns the same point for a zero distance", () => {
    expect(destinationPoint(23.13, 113.26, 0, 45)).toEqual({
      lat: 23.13,
      lon: 113.26,
    });
  });

  it("computes haversine distance", () => {
    expect(haversineKm(23.13, 113.26, 23.13, 113.26)).toBeCloseTo(0, 5);
    const distance = haversineKm(23.1291, 113.2644, 22.5431, 114.0579);
    expect(distance).toBeGreaterThan(90);
    expect(distance).toBeLessThan(120);
  });

  it("builds a closed ring with the requested radius", () => {
    const ring = circleRing(23.13, 113.26, 20, 32);
    expect(ring).toHaveLength(33);
    expect(ring[0]).toEqual(ring[ring.length - 1]);
    for (const [lon, lat] of ring) {
      expect(haversineKm(23.13, 113.26, lat, lon)).toBeCloseTo(20, 1);
    }
  });

  it("documents the prediction limit", () => {
    expect(MAX_PREDICT_SECONDS).toBe(120);
  });
});
