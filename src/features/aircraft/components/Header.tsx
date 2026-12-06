import { Minus, Pin, Plane, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/cn";
import type { LinkState } from "../types";
import { StatusPill } from "./StatusPill";

type HeaderProps = {
  count: number;
  status: LinkState;
  alwaysOnTop: boolean;
  onTogglePin: () => void;
  onMinimize: () => void;
  onClose: () => void;
};

export function Header({
  count,
  status,
  alwaysOnTop,
  onTogglePin,
  onMinimize,
  onClose,
}: HeaderProps) {
  const { t } = useTranslation();

  return (
    <header
      data-tauri-drag-region
      className="header-drag flex h-[54px] shrink-0 items-center gap-2.5 px-3.5"
    >
      <Logo />
      <div data-tauri-drag-region className="min-w-0 flex-1 select-none">
        <div className="wordmark text-strong leading-none">SkyDesk</div>
        <div className="mt-1 truncate text-[8px] font-semibold uppercase tracking-[0.2em] text-faint">
          {t("app.subtitle")}
        </div>
      </div>

      <StatusPill state={status} />

      <div className="tabular flex items-center gap-1 text-[10px] font-semibold text-muted">
        <Plane className="h-3 w-3 -rotate-45 text-faint" strokeWidth={1.8} />
        {count}
      </div>

      <div className="ml-0.5 flex items-center gap-0.5">
        <button
          type="button"
          className="icon-button"
          data-active={alwaysOnTop}
          title={alwaysOnTop ? t("header.unpin") : t("header.pin")}
          aria-label={alwaysOnTop ? t("header.unpin") : t("header.pin")}
          onClick={onTogglePin}
        >
          <Pin className={cn("h-3.5 w-3.5", alwaysOnTop && "fill-current")} />
        </button>
        <button
          type="button"
          className="icon-button"
          title={t("header.minimize")}
          aria-label={t("header.minimize")}
          onClick={onMinimize}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          className="icon-button hover:text-rose-300"
          title={t("header.close")}
          aria-label={t("header.close")}
          onClick={onClose}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
