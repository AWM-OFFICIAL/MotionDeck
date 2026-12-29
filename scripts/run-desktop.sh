#!/usr/bin/env sh
set -eu

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
ROOT_DIR="$(dirname -- "$SCRIPT_DIR")"

if [ -f "$HOME/.cargo/env" ]; then
  # shellcheck disable=SC1091
  . "$HOME/.cargo/env"
fi

if ! command -v cargo >/dev/null 2>&1; then
  echo "cargo not found. Install Rust from https://rustup.rs/ first." >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "npm not found. Install Node.js 20+ first." >&2
  exit 1
fi

cd "$ROOT_DIR"

vite_running() {
  if command -v lsof >/dev/null 2>&1; then
    lsof -iTCP:1420 -sTCP:LISTEN -t >/dev/null 2>&1 && return 0
  fi
  if command -v ss >/dev/null 2>&1; then
    ss -ltn 2>/dev/null | grep -q ':1420 ' && return 0
  fi
  return 1
}

if vite_running; then
  echo "Vite is already on port 1420 — opening the desktop window against it."
  npx tauri dev --config src-tauri/tauri.attach.json
else
  npm run desktop
fi
