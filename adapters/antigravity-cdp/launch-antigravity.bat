@echo off
setlocal
cd /d "%~dp0..\.."
powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing http://127.0.0.1:47890/api/config -TimeoutSec 1 | Out-Null; exit 0 } catch { exit 1 }" >nul 2>nul
if errorlevel 1 (
  start "" /B node src/server.js >nul 2>nul
  timeout /t 1 /nobreak >nul
)
node adapters/antigravity-cdp/cli.mjs launch
if errorlevel 1 pause
