#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
pkg update -y
pkg install -y nodejs-lts proot-distro
if ! proot-distro login debian -- true >/dev/null 2>&1; then proot-distro install debian; fi
proot-distro login debian -- bash -lc 'apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y ca-certificates python3 python3-venv python3-pip python3-dev build-essential curl && python3 -m venv /opt/g38-venv && /opt/g38-venv/bin/python -m pip install --upgrade pip setuptools wheel && /opt/g38-venv/bin/python -m pip install qnexus pytket && /opt/g38-venv/bin/python -c "import sys, qnexus, pytket; print(sys.version); print(qnexus.__name__, pytket.__name__)"'
node --check "$ROOT/tools/termux_quantinuum_bridge.mjs"
printf '\nInstalled Python venv: /opt/g38-venv inside Debian PRoot\n'
printf 'Run relay: node "%s/tools/termux_quantinuum_bridge.mjs"\n' "$ROOT"
printf 'Health: http://127.0.0.1:8787/health\n'
printf 'No broker is configured by default. Set G38_UPSTREAM_URL and optional G38_UPSTREAM_TOKEN in your Termux environment.\n'
