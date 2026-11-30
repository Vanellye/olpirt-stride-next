#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
MODE="${1:---check}"
case "$MODE" in
 --check)
  printf 'Termux architecture: '; uname -m
  printf 'Android kernel: '; uname -r
  if command -v proot-distro >/dev/null 2>&1; then echo 'proot-distro: installed'; else echo 'proot-distro: missing'; fi
  if command -v artiq_coremgmt >/dev/null 2>&1; then echo 'ARTIQ CLI: present'; else echo 'ARTIQ CLI: absent (expected on native Termux)'; fi
  echo 'No packages installed and no network/device connection made.' ;;
 --install-linux)
  command -v pkg >/dev/null 2>&1 || { echo 'Run this script inside Termux.' >&2; exit 2; }
  pkg install -y proot-distro
  proot-distro install debian
  echo 'Debian PRoot installed. Enter with: proot-distro login debian'
  echo 'Nix/ARTIQ compatibility under Android PRoot is experimental and not guaranteed.' ;;
 --enter)
  command -v proot-distro >/dev/null 2>&1 || { echo 'Install proot-distro first: pkg install proot-distro' >&2; exit 2; }
  exec proot-distro login debian ;;
 *) echo 'Usage: termux_artiq_host.sh [--check|--install-linux|--enter]' >&2; exit 2 ;;
esac
