import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useEffect } from "react";
import i18n from "@/i18n";
import { isTauri } from "@/lib/tauri";
import {
  previewSettings,
  previewSnapshot,
} from "@/features/aircraft/mock";
import { useAppStore } from "@/features/aircraft/store";
import type { Settings, Snapshot, Status } from "@/features/aircraft/types";

export function useBootstrap() {
  useEffect(() => {
    const preview = !isTauri();
    const store = useAppStore.getState();
    store.setPreview(preview);

    if (preview) {
      store.setSettings(previewSettings);
      store.setSnapshot(previewSnapshot());
      store.setStatus({
        state: "live",
        lastSuccessAt: Date.now(),
        dataAge: 28,
      });
      store.setReady(true);
    } else {
      document.body.classList.add("tauri");
    }

    let disposed = false;
    const unlisteners: Array<() => void> = [];

    if (!preview) {
      void (async () => {
        try {
          const [settings, snapshot, status] = await Promise.all([
            invoke<Settings>("get_settings"),
            invoke<Snapshot | null>("get_snapshot"),
            invoke<Status>("get_status"),
          ]);
          if (disposed) return;
          store.setSettings(settings);
          store.setSnapshot(snapshot);
          store.setStatus(status);

          // The poller may have completed its first fetch between
          // `get_status` and the event subscription. Do not show
          // "unconfigured" while a real snapshot is already available.
          if (settings.apiBase && status.state === "unconfigured") {
            if (snapshot) {
              const stale = snapshot.stale || snapshot.dataAge > 90;
              useAppStore.getState().setStatus({
                state: stale ? "stale" : "live",
                message:
                  snapshot.message && snapshot.message !== "success"
                    ? snapshot.message
                    : null,
                lastSuccessAt: snapshot.fetchedAt,
                dataAge: snapshot.dataAge,
              });
            } else {
              useAppStore.getState().setStatus({ state: "preparing" });
            }
          }
          void i18n.changeLanguage(settings.language);
        } catch (error) {
          if (!disposed) {
            store.setStatus({
              state: "error",
              message: error instanceof Error ? error.message : String(error),
            });
          }
        } finally {
          if (!disposed) store.setReady(true);
        }

        const snapshotUnlisten = await listen<Snapshot>(
          "skydesk://snapshot",
          (event) => useAppStore.getState().setSnapshot(event.payload),
        );
        const statusUnlisten = await listen<Status>(
          "skydesk://status",
          (event) => useAppStore.getState().setStatus(event.payload),
        );
        const settingsUnlisten = await listen("skydesk://open-settings", () => {
          useAppStore.getState().setSettingsOpen(true);
        });
        if (disposed) {
          snapshotUnlisten();
          statusUnlisten();
          settingsUnlisten();
          return;
        }
        unlisteners.push(
          snapshotUnlisten,
          statusUnlisten,
          settingsUnlisten,
        );
      })();
    }

    const tick = window.setInterval(() => {
      useAppStore.getState().tick(Date.now() / 1000);
    }, 1000);

    return () => {
      disposed = true;
      window.clearInterval(tick);
      unlisteners.forEach((unlisten) => unlisten());
    };
  }, []);
}
