import { useTranslation } from "react-i18next";
import type { LinkState } from "@/features/aircraft/types";

export function StatusPill({ state }: { state: LinkState }) {
  const { t } = useTranslation();
  return (
    <span className="status-pill" data-state={state}>
      <span className="status-dot" />
      {t(`status.${state}`)}
    </span>
  );
}
