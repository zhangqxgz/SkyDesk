const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export function formatAltitude(meters?: number | null): string {
  if (meters == null || !Number.isFinite(meters)) return "—";
  return `${number.format(Math.round(meters))} m`;
}

export function formatAltitudeFeet(meters?: number | null): string {
  if (meters == null || !Number.isFinite(meters)) return "—";
  return `${number.format(Math.round(meters * 3.28084))} ft`;
}

export function formatSpeed(mps?: number | null): string {
  if (mps == null || !Number.isFinite(mps)) return "—";
  return `${number.format(Math.round(mps * 1.94384))} kt`;
}

export function formatDistance(km: number): string {
  if (!Number.isFinite(km)) return "—";
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(km < 10 ? 1 : 0)} km`;
}

export function formatHeading(degrees?: number | null): string {
  if (degrees == null || !Number.isFinite(degrees)) return "—";
  return `${String(Math.round(degrees)).padStart(3, "0")}°`;
}

export function formatAge(seconds?: number | null): string {
  if (seconds == null || !Number.isFinite(seconds)) return "—";
  const total = Math.max(0, Math.round(seconds));
  if (total < 60) return `${total}s`;
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}m ${String(rest).padStart(2, "0")}s`;
}

export function formatClock(unixSeconds?: number | null): string {
  if (unixSeconds == null || !Number.isFinite(unixSeconds)) return "—";
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(unixSeconds * 1000));
}

export function formatCount(value: number): string {
  return number.format(value);
}
