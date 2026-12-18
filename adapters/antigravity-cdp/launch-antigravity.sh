#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

CDP_PORT="${SKYGLASS_CDP_PORT:-47922}"
SERVER_PORT="${PORT:-47890}"

if ! curl -fsS --max-time 1 "http://127.0.0.1:${SERVER_PORT}/api/config" >/dev/null 2>&1; then
  nohup node src/server.js >/dev/null 2>&1 &
  sleep 1
fi

if ! curl -fsS --max-time 1 "http://127.0.0.1:${CDP_PORT}/json/version" >/dev/null 2>&1; then
  if [ "$(uname -s)" = "Darwin" ]; then
    if pgrep -x Antigravity >/dev/null 2>&1; then
      echo "Antigravity is already running without CDP flag. Quit Antigravity first and re-run." >&2
      exit 1
    fi
    open -a Antigravity --args "--remote-debugging-port=${CDP_PORT}" "--remote-debugging-address=127.0.0.1"
  else
    node adapters/antigravity-cdp/cli.mjs launch "--port=${CDP_PORT}"
    exit 0
  fi
fi

for _ in $(seq 1 20); do
  if node adapters/antigravity-cdp/cli.mjs inject "--port=${CDP_PORT}" >/dev/null 2>&1; then
    exit 0
  fi
  sleep 0.4
done
