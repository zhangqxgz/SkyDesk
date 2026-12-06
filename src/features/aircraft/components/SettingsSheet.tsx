import * as Dialog from "@radix-ui/react-dialog";
import {
  CheckCircle2,
  ExternalLink,
  LoaderCircle,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { call, isTauri } from "@/lib/tauri";
import { normalizeBaseUrl } from "@/lib/url";
import { GUANGZHOU } from "../mock";
import { useAppStore } from "../store";
import type { Settings, TestResult } from "../types";

const RADII = [10, 20, 50, 100];
const REFRESH_OPTIONS = [5, 10, 15, 30, 60];

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-5 first:mt-1">
      <div className="mb-2 text-[8px] font-bold uppercase tracking-[0.2em] text-faint">
        {title}
      </div>
      <div className="glass-panel rounded-[12px] px-3 py-2">{children}</div>
    </section>
  );
}

function Row({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <div className="text-[11px] font-medium text-strong">{label}</div>
        {hint ? <div className="mt-0.5 text-[8.5px] text-faint">{hint}</div> : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Toggle({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      className="toggle"
      data-on={value}
      aria-label={label}
      aria-pressed={value}
      onClick={() => onChange(!value)}
    />
  );
}

function Segment<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (next: T) => void;
}) {
  return (
    <div className="flex gap-0.5 rounded-lg border border-white/10 bg-black/20 p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="segment"
          data-active={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function SettingsSheet() {
  const open = useAppStore((state) => state.settingsOpen);
  const setOpen = useAppStore((state) => state.setSettingsOpen);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-backdrop fixed inset-0 z-40" />
        <Dialog.Content
          className="glass-panel fixed inset-x-2.5 bottom-2.5 top-2.5 z-50 flex flex-col overflow-hidden rounded-[20px] outline-none animate-float-in"
          aria-describedby={undefined}
        >
          {open ? <SettingsForm onClose={() => setOpen(false)} /> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SettingsForm({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const settings = useAppStore((state) => state.settings);
  const [draft, setDraft] = useState<Settings>(settings);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const preview = !isTauri();

  const update = (patch: Partial<Settings>) =>
    setDraft((current) => ({ ...current, ...patch }));

  const testConnection = async () => {
    const base = normalizeBaseUrl(draft.apiBase);
    if (!base) {
      setError(t("setup.invalid"));
      return;
    }
    setError(null);
    setTestResult(null);
    setTesting(true);
    try {
      const result = preview
        ? {
            ok: true,
            message: "preview",
            aircraftCount: 8,
            dataAge: 28,
            stale: false,
          }
        : await call<TestResult>("test_connection", {
            apiBase: base,
            latitude: draft.latitude,
            longitude: draft.longitude,
          });
      setTestResult(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("toast.error"));
    } finally {
      setTesting(false);
    }
  };

  const save = async () => {
    const base = normalizeBaseUrl(draft.apiBase);
    if (draft.apiBase.trim() && !base) {
      setError(t("setup.invalid"));
      return;
    }
    const next: Settings = { ...draft, apiBase: base ?? "" };
    setError(null);
    setBusy(true);
    try {
      if (preview) {
        useAppStore.getState().setSettings(next);
      } else {
        const saved = await call<Settings>("save_settings", { settings: next });
        useAppStore.getState().setSettings(saved);
      }
      toast.success(t("settings.saved"));
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("toast.error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flex shrink-0 items-center justify-between px-4 pb-2 pt-3.5">
        <Dialog.Title className="text-[13px] font-semibold text-strong">
          {t("settings.title")}
        </Dialog.Title>
        <button
          type="button"
          className="icon-button -mr-1"
          title={t("settings.close")}
          aria-label={t("settings.close")}
          onClick={onClose}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <Section title={t("settings.connection")}>
          <div className="py-2">
            <div className="text-[10px] font-medium text-strong">
              {t("settings.apiBase")}
            </div>
            <input
              className="field mt-2"
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder={t("setup.placeholder")}
              value={draft.apiBase}
              onChange={(event) => {
                update({ apiBase: event.target.value });
                setError(null);
                setTestResult(null);
              }}
            />
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                className="btn-ghost h-8 flex-1 text-[10px]"
                disabled={testing}
                onClick={() => void testConnection()}
              >
                {testing ? (
                  <LoaderCircle className="h-3 w-3 animate-spin" />
                ) : null}
                {t("settings.test")}
              </button>
              {testResult?.ok ? (
                <span className="flex items-center gap-1 text-[8.5px] text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  {t("setup.success", {
                    count: testResult.aircraftCount,
                  })}
                </span>
              ) : null}
            </div>
            {error ? (
              <div className="mt-1.5 text-[8.5px] text-rose-300">{error}</div>
            ) : null}
            {testResult && !testResult.ok ? (
              <div className="mt-1.5 text-[8.5px] text-rose-300">
                {t("setup.failed")}
                {testResult.message ? ` · ${testResult.message}` : ""}
              </div>
            ) : null}
          </div>
        </Section>

        <Section title={t("settings.location")}>
          <div className="grid grid-cols-2 gap-2 py-2">
            <label className="block">
              <span className="text-[8.5px] text-faint">
                {t("settings.latitude")}
              </span>
              <input
                className="field mt-1 h-8"
                type="number"
                step="0.0001"
                value={draft.latitude}
                onChange={(event) =>
                  update({ latitude: Number(event.target.value) })
                }
              />
            </label>
            <label className="block">
              <span className="text-[8.5px] text-faint">
                {t("settings.longitude")}
              </span>
              <input
                className="field mt-1 h-8"
                type="number"
                step="0.0001"
                value={draft.longitude}
                onChange={(event) =>
                  update({ longitude: Number(event.target.value) })
                }
              />
            </label>
          </div>
          <button
            type="button"
            className="mb-2 text-[8.5px] font-medium text-cyan-300/80 transition hover:text-cyan-200"
            onClick={() =>
              update({
                latitude: GUANGZHOU.latitude,
                longitude: GUANGZHOU.longitude,
              })
            }
          >
            {t("settings.resetLocation")}
          </button>
        </Section>

        <Section title={t("settings.tracking")}>
          <div className="flex flex-wrap gap-1 py-2.5">
            {RADII.map((km) => (
              <button
                key={km}
                type="button"
                className="chip"
                data-active={draft.radiusKm === km}
                onClick={() => update({ radiusKm: km })}
              >
                {t("map.radius", { km })}
              </button>
            ))}
          </div>
          <div className="divider opacity-60" />
          <Row label={t("settings.refresh")}>
            <select
              className="field h-8 w-[92px] py-0 text-[10px]"
              value={draft.refreshSeconds}
              onChange={(event) =>
                update({ refreshSeconds: Number(event.target.value) })
              }
            >
              {REFRESH_OPTIONS.map((seconds) => (
                <option key={seconds} value={seconds}>
                  {t("settings.refreshSeconds", { n: seconds })}
                </option>
              ))}
            </select>
          </Row>
        </Section>

        <Section title={t("settings.appearance")}>
          <Row label={t("settings.language")}>
            <Segment
              value={draft.language}
              options={[
                { value: "zh-CN", label: "中文" },
                { value: "en-US", label: "EN" },
              ]}
              onChange={(language) => update({ language })}
            />
          </Row>
          <div className="divider opacity-60" />
          <Row label={t("settings.theme")}>
            <Segment
              value={draft.theme}
              options={[
                { value: "dark", label: t("settings.dark") },
                { value: "light", label: t("settings.light") },
              ]}
              onChange={(theme) => update({ theme })}
            />
          </Row>
        </Section>

        <Section title={t("settings.window")}>
          <Row label={t("settings.alwaysOnTop")}>
            <Toggle
              label={t("settings.alwaysOnTop")}
              value={draft.alwaysOnTop}
              onChange={(alwaysOnTop) => update({ alwaysOnTop })}
            />
          </Row>
          <div className="divider opacity-60" />
          <Row label={t("settings.startOnStartup")}>
            <Toggle
              label={t("settings.startOnStartup")}
              value={draft.startOnStartup}
              onChange={(startOnStartup) => update({ startOnStartup })}
            />
          </Row>
          <div className="divider opacity-60" />
          <Row label={t("settings.minimizeToTray")}>
            <Toggle
              label={t("settings.minimizeToTray")}
              value={draft.minimizeToTray}
              onChange={(minimizeToTray) => update({ minimizeToTray })}
            />
          </Row>
          <div className="divider opacity-60" />
          <Row label={t("settings.skipTaskbar")}>
            <Toggle
              label={t("settings.skipTaskbar")}
              value={draft.skipTaskbar}
              onChange={(skipTaskbar) => update({ skipTaskbar })}
            />
          </Row>
        </Section>

        <Section title={t("settings.about")}>
          <div className="py-2 text-[9px] text-muted">
            <div className="flex items-center justify-between py-1">
              <span>{t("settings.version")}</span>
              <span className="tabular text-strong">0.1.0</span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span>{t("settings.dataSource")}</span>
              <span className="text-strong">SkySpotter</span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span>{t("settings.noAtc")}</span>
              <span className="text-faint">—</span>
            </div>
            <a
              className="mt-1 inline-flex items-center gap-1 text-[8.5px] text-cyan-300/80 transition hover:text-cyan-200"
              href="https://github.com/zhangqxgz/SkyDesk"
              target="_blank"
              rel="noreferrer"
            >
              {t("settings.github")}
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>
        </Section>
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t border-white/[0.07] px-4 py-3">
        <button type="button" className="btn-ghost flex-1" onClick={onClose}>
          {t("common.close")}
        </button>
        <button
          type="button"
          className="btn-primary flex-1"
          disabled={busy}
          onClick={() => void save()}
        >
          {busy ? (
            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
          ) : null}
          {busy ? t("settings.saving") : t("settings.save")}
        </button>
      </div>
    </>
  );
}
