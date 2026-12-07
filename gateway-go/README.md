# CANIS Alpha local gateway

This server exposes the native CANIS companion registry and interaction API on loopback only.

## Termux

Install Go, Clang, and curl:

    pkg install golang clang curl

Start:

    bash termux-start.sh

The script creates a random local bearer token on first run and stores both server/client token variables in:

    ~/.config/genesis38/providers.env

The file is created with mode 600. The token is never printed. Do not commit this file or paste the token into chat.

Default address: http://127.0.0.1:8766

Routes:

- GET /health — unauthenticated health check
- GET /v1/companions — authenticated native registry
- GET /v1/companions/{id} — authenticated companion lookup
- POST /v1/companions/{id}/interact — authenticated interaction; JSON body contains message

The gateway refuses non-loopback bind addresses. The Genesis38 same-origin gateway proxies /api/mesh/canis/* to this service and injects GENESIS38_CANIS_TOKEN server-side.

This is the native CANIS Alpha gateway. It is separate from the existing private CANIS Sett Gateway MCP endpoint; no MCP endpoint or remote bearer credential is changed here.
