# SkyDesk

> A tiny window to the sky.

![SkyDesk preview](assets/screenshot.png)

*Preview build with demo data.*

SkyDesk is a lightweight desktop flight-radar widget for Windows and Linux. It
sits in a corner of your desktop, shows the aircraft flying near you, and stays
out of the way.

## What it does

- Shows nearby aircraft on a dark, quiet map with a tracking-radius ring.
- Rotates each aircraft icon by its true heading.
- Shows callsign, ICAO24, aircraft type, altitude, ground speed, heading,
  distance and last-seen time.
- Keeps the five closest aircraft in a compact list.
- Tells the truth about data freshness: **LIVE**, **STALE**, **OFFLINE**,
  **NO COVERAGE** and **PREPARING** are distinct states.
- Runs in a frameless, always-on-top, liquid-glass window with tray support.

SkyDesk is intentionally small. It is not a flight-management platform, does
not record or rebroadcast ATC audio, and does not invent aircraft data.

## Data source

SkyDesk connects to your own SkySpotter-compatible backend through its
`/api/v1/flights/nearby` endpoint. No backend address is bundled with the app:
on first launch you enter your backend base URL, and it is stored locally on
your machine only.

## Tech stack

- [Tauri 2](https://v2.tauri.app/) + Rust
- React 19 + TypeScript (strict) + Vite 7
- Tailwind CSS 4 + a small Radix-based UI layer
- MapLibre GL JS + [OpenFreeMap](https://openfreemap.org/) dark style
- Zustand + i18next + Motion
- SQLite for local settings and window state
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

## Map attribution

Map data © OpenStreetMap contributors, rendered with
[OpenFreeMap](https://openfreemap.org/) and [OpenMapTiles](https://www.openmaptiles.org/).
Attribution is shown in the app.

## License

MIT
