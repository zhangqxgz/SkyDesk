import { create } from "zustand";
import type { Settings, Snapshot, Status } from "./types";
import { defaultSettings } from "./mock";

type AppStore = {
  settings: Settings;
  snapshot: Snapshot | null;
  status: Status;
  selectedIcao: string | null;
  now: number;
  ready: boolean;
  preview: boolean;
  settingsOpen: boolean;
  setSettings: (settings: Settings) => void;
  setSnapshot: (snapshot: Snapshot | null) => void;
  setStatus: (status: Status) => void;
  select: (icao24: string | null) => void;
  tick: (now: number) => void;
  setReady: (ready: boolean) => void;
  setPreview: (preview: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
};

export const useAppStore = create<AppStore>((set) => ({
  settings: defaultSettings,
  snapshot: null,
  status: { state: "unconfigured" },
  selectedIcao: null,
  now: Date.now() / 1000,
  ready: false,
  preview: false,
  settingsOpen: false,
  setSettings: (settings) => set({ settings }),
  setSnapshot: (snapshot) => set({ snapshot }),
  setStatus: (status) => set({ status }),
  select: (selectedIcao) => set({ selectedIcao }),
  tick: (now) => set({ now }),
  setReady: (ready) => set({ ready }),
  setPreview: (preview) => set({ preview }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
}));
