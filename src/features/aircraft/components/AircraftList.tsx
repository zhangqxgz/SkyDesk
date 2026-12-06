import { Plane } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  formatAltitude,
  formatDistance,
  formatSpeed,
} from "@/lib/format";
import type { DerivedAircraft } from "../types";

type AircraftListProps = {
  aircraft: DerivedAircraft[];
  total: number;
  selectedIcao: string | null;
  onSelect: (icao24: string) => void;
};

export function AircraftList({
  aircraft,
  total,
  selectedIcao,
  onSelect,
}: AircraftListProps) {
  const { t } = useTranslation();

  return (
    <div className="glass-panel shrink-0 overflow-hidden rounded-[16px]">
      <div className="flex h-8 items-center justify-between px-3">
        <div className="text-[8.5px] font-bold uppercase tracking-[0.22em] text-muted">
          {t("list.title")}
        </div>
        <div className="tabular text-[8.5px] font-medium uppercase tracking-[0.12em] text-faint">
          {t("list.count", { count: total })}
        </div>
      </div>
      <div className="divider opacity-60" />

      {aircraft.length === 0 ? (
        <div className="flex h-[218px] flex-col items-center justify-center gap-2 px-6 text-center">
          <div className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[0.04]">
            <Plane className="h-4 w-4 -rotate-45 text-faint" strokeWidth={1.5} />
          </div>
          <div className="text-[11px] font-medium text-muted">
            {t("list.empty")}
          </div>
          <div className="text-[9.5px] text-faint">{t("list.emptyHint")}</div>
        </div>
      ) : (
        <div>
          {aircraft.map((item, index) => {
            const selected = item.icao24 === selectedIcao;
            return (
              <button
                key={item.icao24}
                type="button"
                className="aircraft-row h-[48px] w-full px-3 text-left"
                data-selected={selected}
                aria-pressed={selected}
                onClick={() => onSelect(item.icao24)}
              >
                <span className="row-index" data-selected={selected}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-semibold tracking-[0.01em] text-strong">
                    {item.callsign ?? t("detail.callsignUnknown")}
                  </span>
                  <span className="mt-0.5 block truncate text-[9.5px] text-muted">
                    {item.model ?? t("detail.typeUnknown")}
                    <span className="mx-1 text-faint">·</span>
                    <span className="tabular">{formatSpeed(item.groundSpeedMps)}</span>
                  </span>
                </span>
                <span className="text-right">
                  <span className="tabular block text-[11px] font-semibold text-strong">
                    {formatDistance(item.distanceKm)}
                  </span>
                  <span className="tabular mt-0.5 block text-[9.5px] text-muted">
                    {formatAltitude(item.altitudeM)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
