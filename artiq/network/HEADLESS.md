# OTI headless runtime

The headless runtime is the primary operator surface. The browser workroom remains
available as an optional diagnostic interface and is not required for service
operation.

## Current milestone

This branch adds a loopback-only, read-only control API and a CLI. It does not
activate peer sessions, packet forwarding, radio hardware, subscriber traffic,
or an internet service. The API reports the profile catalogue honestly: the
switcher currently has one existing QRC-01 session adapter; QRC-02 through
QRC-11 remain specifications until implemented and independently validated.

## CLI

```sh
node tools/oti.mjs help
node tools/oti.mjs status
node tools/oti.mjs profiles
node tools/oti.mjs token
```

Start the API with a locally held secret:

```sh
export OTI_API_TOKEN="$(node tools/oti.mjs token)"
node tools/oti.mjs serve
```

The default listener is `127.0.0.1:8878`. It refuses non-loopback binds.
The public `GET /healthz` endpoint reports process health. The authenticated
`GET /v1/status` and `GET /v1/profiles` endpoints require
`Authorization: Bearer $OTI_API_TOKEN`. No browser, external network, or
website is needed.

## Security boundary

This first control API is deliberately read-only. It has no endpoints to enroll
identities, install keys, initiate peer handshakes, change profiles, forward
packets, or activate radios. Those controls will be added only alongside
validated adapters, explicit operator authorization, persistent anti-replay
state, and peer-to-peer transition/interoperability tests.

## Validation

```sh
node --check artiq/network/oti-headless.mjs
node --check tools/oti.mjs
node --test tools/test_oti_headless.mjs
```

The existing ARTIQ workroom and its source remain unchanged.
