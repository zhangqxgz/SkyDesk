# SkyDesk

> A tiny window to the sky.

![SkyDesk preview](assets/screenshot.png)

*Preview build with demo data.*

SkyDesk is a lightweight desktop flight-radar widget for Windows and Linux. It
sits in a corner of your desktop, shows the aircraft flying near you, and stays
out of the way.

> **Status:** Windows build is verified end-to-end. The Linux build path is
> implemented but still needs to be verified on a Linux host.

## Download

Windows x64: [SkyDesk v0.1.0](https://github.com/zhangqxgz/SkyDesk/releases/tag/v0.1.0)
(NSIS installer or MSI). The build is not code-signed, so Windows SmartScreen
may warn.

## What it does

- Shows nearby aircraft on a dark, quiet map with a tracking-radius ring.
- Rotates each aircraft icon by its true heading.
- Shows callsign, ICAO24, aircraft type, altitude, ground speed, heading,
  distance and last-seen time.
- Keeps the five closest aircraft in a compact list.
- Tells the truth about data freshness: **LIVE**, **STALE**, **OFFLINE**,
  **NO COVERAGE** and **PREPARING** are distinct states, and errors are never
  disguised as live data.
- Runs in a frameless, always-on-top, liquid-glass window.
- Lives in the system tray: close or minimize hides it, and tray/menu or
  `Ctrl+Shift+R` brings it back.
- Supports start-on-startup and remembers window size and position.
- No ATC audio, no fabricated data, no telemetry.

## Data source

SkyDesk connects to your own SkySpotter-compatible backend through its
`/api/v1/flights/nearby` endpoint. No backend address is bundled with the app:
on first launch you enter your backend base URL, and it is stored locally on
your machine only.

## Tech stack

- [Tauri 2](https://v2.tauri.app/) + Rust
- React 19 + TypeScript (strict) + Vite 8
- Tailwind CSS 4 + a small Radix-based UI layer
- MapLibre GL JS 6 + [OpenFreeMap](https://openfreemap.org/) dark style
- Zustand + i18next + Motion
- SQLite for local settings
- Vitest + Testing Library for frontend tests, `cargo test` for Rust

## Development

Prerequisites: Node.js 20+, Rust stable (MSVC toolchain on Windows), and the
platform dependencies required by Tauri 2.

```bash
npm install
npm run tauri dev
```

The first launch asks for your backend base URL. For development you can also
set `SKYDESK_API_BASE` in the environment; it overrides the saved value at
runtime and is never written to disk.

Frontend-only preview (marked as a demo, no backend calls):

```bash
npm run dev
```

Build:

```bash
npm run tauri build
```

## Platform notes

- **Windows 10/11:** uses the WebView2 runtime and the Windows tray. Window
  effects are best on Windows 11 (`micaDark`); Windows 10 and Linux use the CSS
  glass fallback.
- **Linux:** requires WebKitGTK 4.1 and an AppIndicator-compatible tray. Window
  blur depends on the compositor, so SkyDesk uses CSS glass there. The Linux
  build has not yet been verified on a physical Linux host.
- **Shortcut:** `Ctrl+Shift+R` shows/hides the widget. On Wayland it may be
  unavailable; the tray menu remains the fallback.

## Map attribution

Map data © OpenStreetMap contributors, rendered with
[OpenFreeMap](https://openfreemap.org/) and [OpenMapTiles](https://www.openmaptiles.org/).
Attribution is shown in the app.

## License

MIT
