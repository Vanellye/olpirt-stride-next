#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
for bin in go clang curl; do
  command -v "$bin" >/dev/null 2>&1 || {
    echo "Missing $bin. Install with: pkg install golang clang curl"
    exit 1
  }
done
CONFIG="$HOME/.config/genesis38/providers.env"
mkdir -p "$(dirname "$CONFIG")"
touch "$CONFIG"
chmod 600 "$CONFIG"
set -a
. "$CONFIG"
set +a
if [ -z "$(printenv CANIS_GATEWAY_TOKEN || true)" ]; then
  if command -v openssl >/dev/null 2>&1; then
    CANIS_GATEWAY_TOKEN="$(openssl rand -hex 32)"
  else
    CANIS_GATEWAY_TOKEN="$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  fi
  printf '\nCANIS_GATEWAY_TOKEN=%s\n' "$CANIS_GATEWAY_TOKEN" >> "$CONFIG"
fi
if ! grep -q '^GENESIS38_CANIS_TOKEN=' "$CONFIG"; then
  printf 'GENESIS38_CANIS_TOKEN=%s\n' "$CANIS_GATEWAY_TOKEN" >> "$CONFIG"
elif [ "$GENESIS38_CANIS_TOKEN" != "$CANIS_GATEWAY_TOKEN" ]; then
  echo "CANIS token entries do not match in $CONFIG; reconcile them locally before starting."
  exit 1
fi
if ! grep -q '^GENESIS38_CANIS_URL=' "$CONFIG"; then
  printf 'GENESIS38_CANIS_URL=http://127.0.0.1:8766\n' >> "$CONFIG"
fi
chmod 600 "$CONFIG"
set -a
. "$CONFIG"
set +a
export CANIS_GATEWAY_ADDR=127.0.0.1:8766
export CGO_ENABLED=1
if curl -fsS --max-time 2 http://127.0.0.1:8766/health >/dev/null 2>&1; then
  echo "CANIS local gateway already healthy on 127.0.0.1:8766; no duplicate started."
  exit 0
fi
go build -trimpath -o ./canis-sett-gateway .
echo "Starting authenticated CANIS Alpha gateway on 127.0.0.1:8766."
echo "Private provider configuration: $CONFIG (mode 600)"
exec ./canis-sett-gateway
