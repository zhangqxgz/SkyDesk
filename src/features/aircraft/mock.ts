import type { Aircraft, Settings, Snapshot } from "./types";

export const GUANGZHOU = { latitude: 23.1291, longitude: 113.2644 };

export const defaultSettings: Settings = {
  apiBase: "",
  latitude: GUANGZHOU.latitude,
  longitude: GUANGZHOU.longitude,
  radiusKm: 20,
  refreshSeconds: 10,
  language: "zh-CN",
  theme: "dark",
  alwaysOnTop: true,
  skipTaskbar: true,
  minimizeToTray: true,
  startOnStartup: false,
};

export const previewSettings: Settings = {
  ...defaultSettings,
  apiBase: "preview",
};

type PreviewSeed = Omit<Aircraft, "lastSeen"> & { seenSeconds: number };

const PREVIEW_SEEDS: PreviewSeed[] = [
  {
    icao24: "780c2b",
    callsign: "CSN6561",
    model: "Boeing 737-81B",
    latitude: 23.129,
    longitude: 113.373,
    altitudeM: 3210,
    groundSpeedMps: 221,
    headingDeg: 268,
    seenSeconds: 4,
  },
  {
    icao24: "781108",
    callsign: "CES6151",
    model: "Airbus A321-231",
    latitude: 23.235,
    longitude: 113.264,
    altitudeM: 9470,
    groundSpeedMps: 239,
    headingDeg: 182,
    seenSeconds: 9,
  },
  {
    icao24: "7809d6",
    callsign: "CSZ9514",
    model: "Airbus A320-214",
    latitude: 22.99,
    longitude: 113.264,
    altitudeM: 1640,
    groundSpeedMps: 142,
    headingDeg: 8,
    seenSeconds: 14,
  },
  {
    icao24: "780d40",
    callsign: "CCA1906",
    model: "Airbus A330-343",
    latitude: 23.25,
    longitude: 113.12,
    altitudeM: 10980,
    groundSpeedMps: 258,
    headingDeg: 134,
    seenSeconds: 21,
  },
  {
    icao24: "4bb182",
    callsign: "THY84",
    model: "Boeing 787-9",
    latitude: 23.0,
    longitude: 113.43,
    altitudeM: 10620,
    groundSpeedMps: 269,
    headingDeg: 316,
    seenSeconds: 31,
  },
  {
    icao24: "78138e",
    callsign: "CDG8850",
    model: "Boeing 737-800",
    latitude: 23.1,
    longitude: 113.75,
    altitudeM: 8230,
    groundSpeedMps: 231,
    headingDeg: 92,
    seenSeconds: 18,
  },
  {
    icao24: "780b8e",
    callsign: "CSN6784",
    model: "Boeing 737-87L",
    latitude: 23.55,
    longitude: 113.4,
    altitudeM: 6840,
    groundSpeedMps: 209,
    headingDeg: 171,
    seenSeconds: 37,
  },
  {
    icao24: "781efc",
    callsign: "CHH7301",
    model: "Boeing 737-86N",
    latitude: 22.75,
    longitude: 113.1,
    altitudeM: 3010,
    groundSpeedMps: 181,
    headingDeg: 33,
    seenSeconds: 52,
  },
];

/** Demo data used only by the browser preview, never by the desktop app. */
export function previewSnapshot(): Snapshot {
  const nowSeconds = Date.now() / 1000;
  return {
    aircraft: PREVIEW_SEEDS.map(({ seenSeconds, ...aircraft }) => ({
      ...aircraft,
      lastSeen: Math.round(nowSeconds - seenSeconds),
    })),
    fetchedAt: Date.now(),
    dataAge: 28,
    stale: false,
    message: "success",
    source: "SkySpotter",
  };
}
