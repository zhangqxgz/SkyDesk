import { Copy, X } from "lucide-react";
import { motion } from "motion/react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  formatAge,
  formatAltitude,
  formatAltitudeFeet,
  formatDistance,
  formatHeading,
  formatSpeed,
} from "@/lib/format";
import type { DerivedAircraft } from "../types";

type AircraftDetailProps = {
  aircraft: DerivedAircraft;
  source: string;
  onClose: () => void;
};

function Metric({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="min-w-0">
      <div className="text-[7.5px] font-semibold uppercase tracking-[0.16em] text-faint">
        {label}
      </div>
      <div className="tabular mt-1 truncate text-[12px] font-semibold text-strong">
        {value}
      </div>
      {sub ? (
        <div className="tabular mt-0.5 truncate text-[8px] text-faint">{sub}</div>
      ) : null}
    </div>
  );
}

export function AircraftDetail({
  aircraft,
  source,
  onClose,
}: AircraftDetailProps) {
  const { t } = useTranslation();
  const callsign = aircraft.callsign ?? t("detail.callsignUnknown");
  const model = aircraft.model ?? t("detail.typeUnknown");

  const copyIcao = async () => {
    try {
      await navigator.clipboard.writeText(aircraft.icao24);
      toast.success(t("detail.copied"));
    } catch {
      toast.error(t("toast.error"));
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 26, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 18, scale: 0.985 }}
      transition={{ type: "spring", stiffness: 380, damping: 34 }}
      className="detail-sheet absolute inset-x-0 bottom-0 z-30 overflow-hidden rounded-[16px]"
    >
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/45 to-transparent" />

      <div className="flex items-start justify-between gap-3 px-4 pt-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="truncate text-[18px] font-bold tracking-[0.015em] text-strong">
              {callsign}
            </div>
          </div>
          <div className="mt-0.5 truncate text-[10px] text-muted">{model}</div>
        </div>
        <button
          type="button"
          className="icon-button -mr-1 -mt-1 shrink-0"
          title={t("detail.close")}
          aria-label={t("detail.close")}
          onClick={onClose}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-x-2 gap-y-3 px-4">
        <Metric
          label={t("detail.altitude")}
          value={formatAltitude(aircraft.altitudeM)}
          sub={formatAltitudeFeet(aircraft.altitudeM)}
        />
        <Metric
          label={t("detail.speed")}
          value={formatSpeed(aircraft.groundSpeedMps)}
        />
        <Metric
          label={t("detail.heading")}
          value={formatHeading(aircraft.headingDeg)}
        />
        <Metric
          label={t("detail.distance")}
          value={formatDistance(aircraft.distanceKm)}
        />
        <Metric
          label={t("detail.lastSeen")}
          value={formatAge(aircraft.ageSeconds)}
        />
        <Metric label={t("detail.icao24")} value={aircraft.icao24} />
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-1.5 text-[8.5px] text-faint">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-300/80 shadow-[0_0_8px_rgba(110,231,249,0.7)]" />
          <span className="truncate">
            {t("detail.source")} · {source}
          </span>
        </div>
        <button
          type="button"
          className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[8.5px] font-medium text-muted transition hover:bg-white/5 hover:text-strong"
          onClick={() => void copyIcao()}
        >
          <Copy className="h-3 w-3" />
          {t("detail.copy")}
        </button>
      </div>
    </motion.div>
  );
}
