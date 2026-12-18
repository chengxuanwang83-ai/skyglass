# Antigravity Desktop CDP Mode (Zero File Modification)

Recommended cross-platform adapter for Antigravity Desktop (`Windows`, `macOS`, `Linux`).
Injects the SkyGlass canvas and glassmorphism styles over localhost Chrome DevTools Protocol (`127.0.0.1:47922`) without modifying `app.asar` or breaking client signatures.

## Why CDP Mode

- Leaves Antigravity's installed files and digital signature untouched.
- Survives Antigravity auto-updates with no re-patching required.
- Supports hot style updates without restarting the desktop app.
- Works across Windows, macOS, and Linux.

## Quick Start

1. Start the SkyGlass local server (`npm start` or visit `http://127.0.0.1:47890`).
2. Create a launcher shortcut from the control panel (`无改包快捷方式` / `CDP Shortcut`), or run:
   ```bash
   npm run antigravity:cdp -- shortcut
   ```
3. Close any existing Antigravity window started without debugging flags, then open Antigravity via the `Antigravity (SkyGlass)` shortcut (or run `npm run antigravity:cdp -- launch` / `launch-antigravity.bat` / `launch-antigravity.sh`).

SkyGlass automatically watches `127.0.0.1:47922` (only targeting processes whose `User-Agent` identifies Antigravity) and injects the sky canvas within seconds.

## CLI Commands

```bash
node adapters/antigravity-cdp/cli.mjs status
node adapters/antigravity-cdp/cli.mjs shortcut
node adapters/antigravity-cdp/cli.mjs launch
node adapters/antigravity-cdp/cli.mjs inject
node adapters/antigravity-cdp/cli.mjs watch
```
