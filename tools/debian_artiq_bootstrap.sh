#!/usr/bin/env bash
set -euo pipefail
REPO_URL="https://github.com/Vanellye/olpirt-stride-next.git"
BRANCH="feature/cmake-canis-foundation"
DEST="${1:-$HOME/olpirt-stride-next}"
if [[ "$(id -u)" -ne 0 ]]; then SUDO=""; else SUDO=""; fi
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates git python3 python3-venv python3-pip
if [[ -d "$DEST/.git" ]]; then
  git -C "$DEST" fetch origin "$BRANCH"
  git -C "$DEST" checkout "$BRANCH"
  git -C "$DEST" pull --ff-only origin "$BRANCH"
else
  git clone --branch "$BRANCH" --single-branch "$REPO_URL" "$DEST"
fi
cd "$DEST"
printf '\nRepository: '; git remote get-url origin
printf 'Branch: '; git branch --show-current
printf '\nRunning Ɣơ / DIG tests...\n'
python3 -m unittest discover -s tools -p 'test_*.py' -v
printf '\nDebian host bootstrap complete. ARTIQ itself is not installed by this script.\n'
printf 'Next: identify the core gateware/release before selecting a compatible official ARTIQ environment.\n'
