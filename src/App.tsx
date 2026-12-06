import { LoaderCircle } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Toaster, toast } from "sonner";
import { Logo } from "@/components/Logo";
import { ResizeHandles } from "@/components/ResizeHandles";
import i18n from "@/i18n";
import { call, isTauri } from "@/lib/tauri";
import { AircraftDetail } from "./features/aircraft/components/AircraftDetail";
import { AircraftList } from "./features/aircraft/components/AircraftList";
import { Footer } from "./features/aircraft/components/Footer";
import { Header } from "./features/aircraft/components/Header";
import { MapView } from "./features/aircraft/components/MapView";
import { SettingsSheet } from "./features/aircraft/components/SettingsSheet";
import { SetupScreen } from "./features/aircraft/components/SetupScreen";
import { deriveAircraft, nearest } from "./features/aircraft/derive";
import { previewSnapshot } from "./features/aircraft/mock";
import { useAppStore } from "./features/aircraft/store";
import type { Settings } from "./features/aircraft/types";
import { useBootstrap } from "./features/aircraft/useBootstrap";

function LoadingScreen() {
  return (
    <div className="skydesk-shell">
      <div className="shell-content items-center justify-center gap-3">
        <Logo size={46} />
        <LoaderCircle className="h-4 w-4 animate-spin text-cyan-300/70" />
      </div>
    </div>
  );
}

export default function App() {
  const { t } = useTranslation();
  useBootstrap();

  const settings = useAppStore((state) => state.settings);
  const snapshot = useAppStore((state) => state.snapshot);
  const status = useAppStore((state) => state.status);
  const selectedIcao = useAppStore((state) => state.selectedIcao);
  const now = useAppStore((state) => state.now);
  const ready = useAppStore((state) => state.ready);
  const preview = useAppStore((state) => state.preview);

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    void i18n.changeLanguage(settings.language);
    const root = document.documentElement;
    const light = settings.theme === "light";
    root.classList.toggle("light", light);
    root.classList.toggle("dark", !light);
    root.lang = settings.language;
  }, [settings.language, settings.theme]);

  const aircraft = useMemo(
    () => deriveAircraft(snapshot, settings, now),
    [snapshot, settings, now],
  );
  const nearby = useMemo(() => nearest(aircraft, 5), [aircraft]);
  const selected =
    aircraft.find((item) => item.icao24 === selectedIcao) ?? null;

  const persist = async (next: Settings) => {
    useAppStore.getState().setSettings(next);
    if (!isTauri()) return;
    try {
      const saved = await call<Settings>("save_settings", { settings: next });
      useAppStore.getState().setSettings(saved);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("toast.error"));
    }
  };

  const handleSelect = (icao24: string | null) => {
    const current = useAppStore.getState().selectedIcao;
    useAppStore.getState().select(icao24 && icao24 === current ? null : icao24);
  };

  const handleTogglePin = () => {
    const current = useAppStore.getState().settings;
    const optimistic = !current.alwaysOnTop;
    useAppStore.getState().setSettings({ ...current, alwaysOnTop: optimistic });
    if (!isTauri()) return;
    void call<boolean>("toggle_always_on_top")
      .then((value) => {
        useAppStore.getState().setSettings({
          ...useAppStore.getState().settings,
          alwaysOnTop: value,
        });
      })
      .catch((cause: unknown) => {
        toast.error(cause instanceof Error ? cause.message : t("toast.error"));
      });
  };

  const handleMinimize = () => {
    if (!isTauri()) return;
    void call("minimize_window").catch(() => undefined);
  };

  const handleClose = () => {
    if (!isTauri()) return;
    void call("close_window").catch(() => undefined);
  };

  const handleRefresh = async () => {
    if (!isTauri()) {
      useAppStore.getState().setSnapshot(previewSnapshot());
      return;
    }
    setRefreshing(true);
    try {
      await call("refresh_now");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("toast.error"));
    } finally {
      window.setTimeout(() => setRefreshing(false), 700);
    }
  };

  if (!ready) return <LoadingScreen />;

  if (!settings.apiBase) {
    return (
      <>
        <SetupScreen onConnected={() => undefined} />
        <ResizeHandles />
        <Toaster
          position="bottom-center"
          theme={settings.theme}
          toastOptions={{ style: { fontSize: "11px", borderRadius: "10px" } }}
        />
      </>
    );
  }

  return (
    <>
      <div className="h-full">
        <div className="skydesk-shell">
          <div className="shell-content">
            <Header
              count={aircraft.length}
              status={status.state}
              alwaysOnTop={settings.alwaysOnTop}
              onTogglePin={handleTogglePin}
              onMinimize={handleMinimize}
              onClose={handleClose}
            />

            <main className="flex min-h-0 flex-1 flex-col gap-2 px-2.5 pb-2.5">
              <div className="min-h-0 flex-1">
                <MapView
                  aircraft={aircraft}
                  center={{
                    lat: settings.latitude,
                    lon: settings.longitude,
                  }}
                  radiusKm={settings.radiusKm}
                  selectedIcao={selectedIcao}
                  theme={settings.theme}
                  onSelect={handleSelect}
                  onRadiusChange={(radiusKm) =>
                    void persist({ ...settings, radiusKm })
                  }
                />
              </div>

              <div className="relative shrink-0">
                <AircraftList
                  aircraft={nearby}
                  total={aircraft.length}
                  selectedIcao={selectedIcao}
                  onSelect={handleSelect}
                />
                <AnimatePresence>
                  {selected ? (
                    <AircraftDetail
                      key={selected.icao24}
                      aircraft={selected}
                      source={snapshot?.source ?? "SkySpotter"}
                      onClose={() => useAppStore.getState().select(null)}
                    />
                  ) : null}
                </AnimatePresence>
              </div>

              <Footer
                status={status}
                snapshot={snapshot}
                now={now}
                preview={preview}
                refreshing={refreshing}
                onRefresh={() => void handleRefresh()}
                onOpenSettings={() =>
                  useAppStore.getState().setSettingsOpen(true)
                }
              />
            </main>
          </div>
        </div>
      </div>

      <SettingsSheet />
      <ResizeHandles />
      <Toaster
        position="bottom-center"
        theme={settings.theme}
        toastOptions={{ style: { fontSize: "11px", borderRadius: "10px" } }}
      />
    </>
  );
}
