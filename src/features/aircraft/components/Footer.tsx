import { RefreshCw, Settings2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatAge } from "@/lib/format";
import type { Snapshot, Status } from "../types";

type FooterProps = {
  status: Status;
  snapshot: Snapshot | null;
  now: number;
  preview: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenSettings: () => void;
};

export function Footer({
  status,
  snapshot,
  now,
  preview,
  refreshing,
  onRefresh,
  onOpenSettings,
}: FooterProps) {
  const { t } = useTranslation();
  const dataAge = snapshot
    ? snapshot.dataAge + Math.max(0, now - snapshot.fetchedAt / 1000)
    : (status.dataAge ?? null);

  const detail =
    status.state === "live"
      ? t("footer.source")
      : status.state === "offline" || status.state === "error"
        ? (status.message ?? t(`status.${status.state}`))
        : t(`status.${status.state}`);

  return (
    <footer className="flex h-9 shrink-0 items-center justify-between gap-2 px-1">
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="footer-dot" data-state={status.state} />
        <span className="truncate text-[8.5px] font-semibold uppercase tracking-[0.16em] text-muted">
          {detail}
        </span>
        {preview ? (
          <span className="rounded border border-amber-300/25 bg-amber-300/10 px-1 py-0.5 text-[7px] font-bold tracking-[0.12em] text-amber-300">
            {t("preview.badge")}
          </span>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <span className="tabular text-[8.5px] text-faint">
          {dataAge == null ? "—" : t("footer.updated", { age: formatAge(dataAge) })}
        </span>
        <button
          type="button"
          className="icon-button h-6 w-6"
          title={t("footer.refresh")}
          aria-label={t("footer.refresh")}
          onClick={onRefresh}
        >
          <RefreshCw
            className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`}
          />
        </button>
        <button
          type="button"
          className="icon-button h-6 w-6"
          title={t("settings.title")}
          aria-label={t("settings.title")}
          onClick={onOpenSettings}
        >
          <Settings2 className="h-3 w-3" />
        </button>
      </div>
    </footer>
  );
}
