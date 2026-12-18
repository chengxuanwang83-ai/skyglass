# SkyGlass

[![CI](https://github.com/chengxuanwang83-ai/skyglass/actions/workflows/ci.yml/badge.svg)](https://github.com/chengxuanwang83-ai/skyglass/actions/workflows/ci.yml)

**SkyGlass** is a zero-dependency local atmospheric sky, real-time astronomy, and luminance-adaptive frosted-glass UI engine built for AI desktop workspaces.

**[Try Online Live Demo →](https://chengxuanwang83-ai.github.io/skyglass/)** · English | [简体中文](README.zh-CN.md)

## Previews

| Sunset Afterglow | Clear Night & Starfield |
| :---: | :---: |
| ![Sunset Afterglow](docs/previews/sunset-afterglow.png) | ![Clear Night](docs/previews/clear-night.png) |
| **Night Rain** | **Daytime Thunderstorm** |
| ![Night Rain](docs/previews/night-rain.png) | ![Daytime Thunderstorm](docs/previews/day-storm.png) |
| **Great Comet & Deep Sky** | **Dynamic Snow & Frosted Glass** |
| ![Great Comet & Deep Sky](docs/previews/comet-deep-sky.png) | ![Dynamic Snow & Frosted Glass](docs/previews/winter-frost-snow.png) |

## Features

- **Real-Time Weather & Multi-Source Geocoding**: Fetches live weather, cloud cover, wind, visibility, and air quality via Open-Meteo with zero API keys required. Includes multi-provider reverse geocoding (`photon.komoot.io`, `api-bdc.net`, `api.bigdatacloud.net`) with offline nearby-city fallback.
- **True Spherical Astronomy**: Computes solar trajectory, sunrise/sunset, continuous 29.53-day lunar phase, a compact 4,080-star BSC5 catalog (142 named bright stars with trilingual `en`/`zh`/`ja` labels + 3,938 Base64-packed stars to mag 5.8) with moonlight/cloud/PM2.5 limiting magnitude, Auto/City/Suburb/Dark Bortle presets, sparse low-frequency star twinkling, constellations, analytical Milky Way, 4 naked-eye planets (Venus, Mars, Jupiter, Saturn with rings), and interactive right-click sky pan & tilt (`5°–85°` pitch) in both the control panel and Antigravity desktop.
- **Live Space Weather, Satellites & Celestial Events**:
  - **Aurora**: Real-time NOAA SWPC Kp index and OVATION aurora oval data rendered as multi-layer silky drapery.
  - **Space Stations & Comets**: Live CelesTrak orbital propagation for ISS, Tiangong (CSS), and Hubble with 24h visible-pass prediction, plus MPC comet tracking with twin ion and curved dust tails and simulation presets.
  - **Eclipses & Meteors**: Built-in 2026–2030 NASA solar and lunar eclipse catalog, active radiant-point showers, GMN flux, NASA JPL CNEOS fireballs, hover star/satellite/comet inspector in both the control panel and Antigravity desktop, and one-click Celestial Time-Machine jump.
- **Living Weather Glass & Eco Mode**: Measures live sky luminance for adaptive dark/light contrast (including night selection-bar contrast), adds optional per-snowflake composer snow accumulation with interactive shedding, raindrop rim splashes, continuous temperature-driven window frost, humid edge condensation mist that clears on hover or typing, persistent glass opacity/blur sliders, and background-aware Eco FPS throttling.
- **Trilingual UI**: Built-in English (`en`), Simplified Chinese (`zh`), and Japanese (`ja`) language switcher in the local control panel (`http://127.0.0.1:47890`).

## Quick Start

Requires **Node.js 18+** with zero external npm dependencies:

```bash
git clone https://github.com/chengxuanwang83-ai/skyglass.git
cd skyglass
npm start
```

Open `http://127.0.0.1:47890` in your browser to use the interactive preview and control panel.

## Workspace Adapters

| Target | Location | Platform | Integration Method | Notes |
| --- | --- | --- | --- | --- |
| Browser Preview & Control Panel | `public/` | Windows / macOS / Linux | Local HTTP (`127.0.0.1:47890`) | Completely non-invasive; zero client edits |
| Cherry Studio | [`adapters/cherry-studio/`](adapters/cherry-studio/README.md) | Windows / macOS / Linux | 1-line Custom CSS `@import` | Non-invasive; serves live animated SVG backdrop + HUD card |
| Antigravity Desktop (CDP) | [`adapters/antigravity-cdp/`](adapters/antigravity-cdp/README.md) | Windows / macOS / Linux | Localhost Chrome DevTools Protocol (`127.0.0.1:47922`) | **Recommended**: Zero client file edits, preserves digital signature, survives client updates, supports hot reload |
| Antigravity Desktop (Legacy Patch) | [`adapters/antigravity-patch/`](adapters/antigravity-patch/README.md) | Windows only | Optional local `resources/app.asar` patch | Legacy file-patch fallback with SHA-256 backup and 1-click uninstall (`uninstall.bat`); client updates require re-patching |
| Antigravity Autostart Bridge | [`adapters/antigravity-autostart/`](adapters/antigravity-autostart/README.md) | Windows (WMI) / Cross-platform | Optional MCP bridge plugin | Auto-starts `src/server.js` on launch with 120s delayed shutdown across restarts |

## Architecture

- `src/core/astronomy.js` — Shared pure-JS solar, lunar, 4,080-star BSC5 starfield, planet, eclipse, and meteor engine
- `src/core/weather.js` — Open-Meteo weather fetcher, multi-language city search, and offline defaults
- `src/core/aurora.js`, `src/core/meteors.js`, `src/core/satellites.js` & `src/core/comets.js` — Live NOAA SWPC aurora, GMN meteors, NASA fireballs, CelesTrak space stations, and MPC comet trackers
- `src/core/config.js` — Local config storage and multi-source reverse geocoding with offline fallback
- `src/core/backdrop-svg.js` — Self-contained animated SVG backdrop and HUD generator for CSS-only adapters
- `src/core/cdp-client.js` & `src/core/antigravity-cdp.js` — Zero-dependency localhost WebSocket CDP client, cross-platform launcher, and hot-reload injector for Antigravity Desktop
- `src/server.js` — Local HTTP server and lifecycle manager bound strictly to `127.0.0.1:47890`
- `public/` — Canvas 2D sky engine (`sky-engine.js`), glass design tokens (`glass.css`), i18n dictionary (`i18n.js`), and interactive control panel (`index.html`)

## Privacy & Security

- Binds strictly to `127.0.0.1:47890` (loopback only).
- Zero telemetry, zero analytics, and zero external npm packages.
- Only fetches public weather and astronomy endpoints (Open-Meteo, NOAA SWPC, GMN, NASA JPL CNEOS, CelesTrak, vanbuitenen / MPC, Photon / BigDataCloud geocoding) and never inspects or transmits user credentials.

## Disclaimer

SkyGlass is an independent, unofficial open-source project under the [MIT License](LICENSE). The core engine, browser preview, Cherry Studio CSS theme, and `adapters/antigravity-cdp/` (localhost CDP runtime styling) never modify third-party installation binaries or files on disk.

**Notice on Legacy `app.asar` Patch (`adapters/antigravity-patch/`):** Modifying local `resources/app.asar` files alters official client files and invalidates package integrity/signatures. Although SkyGlass only touches UI appearance and never reads, proxies, or shares credentials or API requests, third-party client Terms of Service may restrict modifying distributed client files. We recommend using `adapters/antigravity-cdp/` instead, or restoring the untouched client with `adapters/antigravity-patch/uninstall.bat`. You assume full responsibility for opting into any local client file modification. Nothing in this repository redistributes proprietary binaries, and SkyGlass is not affiliated with or endorsed by Google, OpenAI, Anthropic, or Cherry Studio.
