#!/usr/bin/env bash
set -euo pipefail

PORT="${1:-4173}"
LOG_FILE="$(mktemp -t riyaz-http-log.XXXXXX)"

python3 -m http.server "$PORT" >"$LOG_FILE" 2>&1 &
SERVER_PID=$!

cleanup() {
  if kill -0 "$SERVER_PID" >/dev/null 2>&1; then
    kill "$SERVER_PID" >/dev/null 2>&1 || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
  rm -f "$LOG_FILE"
}
trap cleanup EXIT

for _ in {1..20}; do
  if curl -fsS "http://127.0.0.1:${PORT}/" >/dev/null 2>&1; then
    break
  fi
  sleep 0.2
 done

curl -fsS "http://127.0.0.1:${PORT}/" | grep -q "Daily Riyaz Companion"
curl -fsS "http://127.0.0.1:${PORT}/app.js" | grep -q "const TAALS"
curl -fsS "http://127.0.0.1:${PORT}/styles.css" | grep -q "beat-strip"

node --check app.js >/dev/null

printf 'Smoke test passed on http://127.0.0.1:%s\n' "$PORT"
