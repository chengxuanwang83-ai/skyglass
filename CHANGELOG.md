# Changelog

All notable changes to SkyGlass are documented in this file.

## [0.2.1] - 2026-12-06

### Fixed
- Corrected Earth heliocentric vector sign in `earthHeliocentric()` and aligned comet vector math to J2000.0 ecliptic coordinates.
- Fixed the near-parabolic Barker's equation factor of 2 (`s^3 + 3s = 2W`).
- Updated offline fallback orbital elements (`2P/Encke`, `10P/Tempel 2`, `45P/Honda-Mrkos-Pajdusakova`, `C/2026 C1 (Tsuchinshan)`) to match current MPC elements.
- Aligned meteor shower activity solar longitude to J2000.0 (`computeSolarLongitudeJ2000Deg()`) so peak activity windows match IMO predictions.
- Added `/api/comets` with `utcMs` support and simulation-mode debounced synchronization so the Celestial Time-Machine recomputes comet positions and magnitudes for simulated dates.

### Docs & Previews
- Added v0.2.0 Great Comet and Winter Frost & Snow preview screenshots and updated bilingual README disclosures and verified Antigravity 2.38 compatibility.

## [0.2.0] - 2026-12-05

### Added
- **4,080-Star BSC5 Deep-Sky Catalog**: 142 named bright stars with trilingual (`en`/`zh`/`ja`) labels plus 3,938 Base64-packed stars to mag 5.8, real-time moonlight/cloud/PM2.5 extinction, Auto/City/Suburb/Dark Bortle presets, and sparse low-frequency twinkling.
- **Live Space Stations & Comets**: CelesTrak OMM propagation for ISS, Tiangong (CSS), and Hubble with 24h visible-pass prediction, plus MPC comet tracking with twin ion and curved dust tails and simulation presets.
- **Interactive Sky Camera & Hover Inspector**: Right-click drag pan and tilt (`5°–85°` pitch), hover star/planet/satellite/comet inspector in both the control panel and Antigravity desktop, and one-click Celestial Time-Machine jump.
- **Living Weather Glass & Eco Mode**: Per-snowflake organic snow accumulation with interactive shedding, raindrop rim splashes, continuous temperature-driven window frost, humid edge condensation mist that clears on hover or typing, persistent opacity/blur sliders, night selection-bar contrast fix, and background-aware Eco FPS throttling.

## [0.1.0] - 2026-12-04

### Added
- Initial release of the zero-dependency local atmospheric sky, real-time astronomy, and luminance-adaptive frosted-glass engine.
- Open-Meteo real-time weather/AQI integration, multi-provider reverse geocoding, NOAA SWPC aurora oval, GMN/NASA meteor & fireball tracking, Cherry Studio CSS adapter, Antigravity Windows ASAR patcher, and trilingual (`zh`/`en`/`ja`) control panel.
