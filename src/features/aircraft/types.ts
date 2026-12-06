export type Theme = "dark" | "light";
export type Language = "zh-CN" | "en-US";

export type Aircraft = {
  icao24: string;
  callsign?: string | null;
  model?: string | null;
  latitude: number;
  longitude: number;
  altitudeM?: number | null;
  groundSpeedMps?: number | null;
  headingDeg?: number | null;
  /** Unix seconds, from the backend `ts` field. */
  lastSeen: number;
};

export type Snapshot = {
  aircraft: Aircraft[];
  /** Unix milliseconds when SkyDesk received the snapshot. */
  fetchedAt: number;
  /** Backend snapshot age in seconds. */
  dataAge: number;
  stale: boolean;
  message: string;
  source: string;
};

export type LinkState =
  | "live"
  | "stale"
  | "offline"
  | "no_coverage"
  | "preparing"
  | "unconfigured"
  | "error";

export type Status = {
  state: LinkState;
  message?: string | null;
  lastSuccessAt?: number | null;
  dataAge?: number | null;
};

export type Settings = {
  apiBase: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
  refreshSeconds: number;
  language: Language;
  theme: Theme;
  alwaysOnTop: boolean;
  skipTaskbar: boolean;
  minimizeToTray: boolean;
  startOnStartup: boolean;
};

export type TestResult = {
  ok: boolean;
  message: string;
  aircraftCount: number;
  dataAge: number;
  stale: boolean;
};

export type DerivedAircraft = Aircraft & {
  predictedLat: number;
  predictedLon: number;
  distanceKm: number;
  ageSeconds: number;
};
