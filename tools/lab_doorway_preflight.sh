#!/usr/bin/env bash
set -euo pipefail

MODE="${1:---check}"
TARGET="${2:-}"

case "$MODE" in
  --check)
    echo "LAB DOORWAY PREFLIGHT — inspection only"
    printf '\n== Interfaces ==\n'
    ip -brief address 2>/dev/null || ifconfig 2>/dev/null || true
    printf '\n== Routes ==\n'
    ip route 2>/dev/null || route -n 2>/dev/null || true
    printf '\n== VPN tooling ==\n'
    command -v wg || echo "WireGuard CLI not installed"
    command -v wg-quick || echo "wg-quick not installed"
    printf '\n== Tethering hints ==\n'
    echo "Check Android USB tethering and Wi-Fi hotspot from router admin UI."
    echo "No configuration, network probe, or device operation performed."
    ;;
  --route-check)
    if [[ -z "$TARGET" ]]; then
      echo "Usage: $0 --route-check <lab-host-ip>" >&2
      exit 2
    fi
    python3 - "$TARGET" <<'PY'
import ipaddress, subprocess, sys
target = str(ipaddress.ip_address(sys.argv[1]))
result = subprocess.run(["ip", "route", "get", target], text=True, capture_output=True)
print(result.stdout or result.stderr, end="")
raise SystemExit(result.returncode)
PY
    ;;
  *)
    echo "Usage: $0 [--check|--route-check <lab-host-ip>]" >&2
    exit 2
    ;;
esac
