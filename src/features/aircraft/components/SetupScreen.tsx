import {
  CheckCircle2,
  LoaderCircle,
  Radio,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Logo } from "@/components/Logo";
import { useAppStore } from "@/features/aircraft/store";
import type { Settings, TestResult } from "@/features/aircraft/types";
import { call, isTauri } from "@/lib/tauri";
import { normalizeBaseUrl } from "@/lib/url";

type SetupScreenProps = {
  onConnected: () => void;
};

export function SetupScreen({ onConnected }: SetupScreenProps) {
  const { t } = useTranslation();
  const settings = useAppStore((state) => state.settings);
  const [base, setBase] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const preview = !isTauri();

  const runTest = async (): Promise<TestResult | null> => {
    const normalized = normalizeBaseUrl(base);
    if (!normalized) {
      setError(t("setup.invalid"));
      return null;
    }
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const response = preview
        ? {
            ok: true,
            message: "preview",
            aircraftCount: 8,
            dataAge: 28,
            stale: false,
          }
        : await call<TestResult>("test_connection", {
            apiBase: normalized,
            latitude: settings.latitude,
            longitude: settings.longitude,
          });
      setResult(response);
      return response;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("toast.error"));
      return null;
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    const normalized = normalizeBaseUrl(base);
    if (!normalized) {
      setError(t("setup.invalid"));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const next: Settings = { ...settings, apiBase: normalized };
      if (preview) {
        useAppStore.getState().setSettings(next);
      } else {
        const saved = await call<Settings>("save_settings", {
          settings: next,
        });
        useAppStore.getState().setSettings(saved);
      }
      onConnected();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("toast.error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="skydesk-shell">
      <div className="shell-content items-center justify-center overflow-y-auto px-6 py-8">
        <div className="pointer-events-none absolute inset-0 opacity-70">
          <div className="absolute left-1/2 top-[18%] h-64 w-64 -translate-x-1/2 rounded-full border border-cyan-300/[0.07]" />
          <div className="absolute left-1/2 top-[18%] h-44 w-44 -translate-x-1/2 rounded-full border border-cyan-300/[0.1]" />
          <div className="absolute left-1/2 top-[18%] h-24 w-24 -translate-x-1/2 rounded-full border border-cyan-300/[0.16]" />
        </div>

        <div className="relative flex flex-col items-center">
          <Logo size={58} className="shadow-[0_20px_50px_rgba(34,211,238,0.18)]" />
          <div className="wordmark mt-4 text-[12px] text-strong">SkyDesk</div>
          <div className="mt-1.5 text-[9px] uppercase tracking-[0.18em] text-faint">
            {t("app.tagline")}
          </div>
        </div>

        <div className="relative mt-9 w-full max-w-[310px]">
          <h1 className="text-[15px] font-semibold text-strong">
            {t("setup.title")}
          </h1>
          <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
            {t("setup.subtitle")}
          </p>

          <input
            className="field mt-4"
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder={t("setup.placeholder")}
            value={base}
            onChange={(event) => {
              setBase(event.target.value);
              setError(null);
              setResult(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") void runTest();
            }}
          />

          {error ? (
            <div className="mt-2 text-[9px] text-rose-300">{error}</div>
          ) : null}

          {result ? (
            <div
              className={`mt-2 flex items-start gap-1.5 text-[9px] leading-relaxed ${
                result.ok ? "text-emerald-300" : "text-rose-300"
              }`}
            >
              {result.ok ? (
                <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0" />
              ) : null}
              <span>
                {result.ok
                  ? `${t("setup.success", { count: result.aircraftCount })}${
                      result.message && result.message !== "success"
                        ? ` · ${result.message}`
                        : ""
                    }`
                  : `${t("setup.failed")}${result.message ? ` · ${result.message}` : ""}`}
              </span>
            </div>
          ) : null}

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              className="btn-ghost flex-1"
              disabled={busy}
              onClick={() => void runTest()}
            >
              {busy ? (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Radio className="h-3.5 w-3.5" />
              )}
              {busy ? t("setup.testing") : t("setup.test")}
            </button>
            <button
              type="button"
              className="btn-primary flex-1"
              disabled={busy || !base.trim()}
              onClick={() => void save()}
            >
              {t("setup.save")}
            </button>
          </div>

          <p className="mt-5 flex items-start gap-1.5 text-[8.5px] leading-relaxed text-faint">
            <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" />
            {t("setup.privacy")}
          </p>
        </div>
      </div>
    </div>
  );
}
