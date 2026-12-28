# 7'OG Smoothware Network Core + OTI

This repository branch contains the software-only network foundation and the OTI (7'OG Transient Internet) evolution.

## Run locally

From the repository root with Node.js 20 or newer:

```sh
node tools/og-serve.mjs
```

Open the ARTIQ network workroom:

```
http://127.0.0.1:8877/
```

Open the OTI transient internet workroom (all routes below resolve to the same page):

```
http://127.0.0.1:8877/workroom
http://127.0.0.1:8877/oti
http://127.0.0.1:8877/transient.html
http://127.0.0.1:8877/artiq/transient.html
```

Check server health:

```
http://127.0.0.1:8877/healthz
```

The server binds to loopback only. It does not expose a LAN service, activate a radio, create an ISP uplink, or enable live subscriber traffic.

## OTI foundation

- **OTI-FABRIC** — expiring contact leases, authorized upstream selection and adapter boundaries.
- **OTI-DTN** — bounded store-and-forward queue with TTL, payload digests, custody leases, retries and acknowledgements. The current queue is memory-backed.
- **OTI-BROADCAST** — authorized source ingestion with provenance. It does not intercept private transmissions or bypass access controls.
- **OTI-ENVELOPE** — Ed25519-signed message envelopes binding sender key identity, payload digest, content type, message ID and expiry. Verification requires an operator-controlled trusted-key map. The included replay guard is in-memory; production requires persistent replay state, key enrollment, revocation and rotation.
- **OTI-PROVIDER** — service plans, subscriber states and authorization-gated provisioning. It is not yet a packet-forwarding gateway, billing platform, routing system or complete ISP.
- **OTI-WORKROOM** — local simulation UI with explicit simulation-only labeling.

## Verification

```sh
node --check tools/og-serve.mjs
node --test tools/test_og_serve.mjs
node --test tools/test_og_network.mjs
node --test tools/test_oti_network.mjs
node --test tools/test_oti_envelope.mjs
```

## Security and service boundaries

- A path is eligible only when connected, explicitly authorized and marked as an internet upstream.
- A transient contact is an expiring opportunity, not a guarantee of reachability.
- Queue custody is not delivery; a valid authenticated receipt is required before acknowledging an item.
- Sender signatures are verified against operator-enrolled public keys; caller-provided verification flags are not trusted.
- Classical cryptography, semantic encodings and virtual adapters are not quantum transmission.
- The Ɣơ semantic layer can enrich and structure information; it does not exceed the physical channel's capacity.
- Physical connectivity still requires authorized fiber, copper, cellular, Wi-Fi, CBRS or other actual bearer infrastructure and its applicable approvals.
- St. Louis is the initial deployment geography, not a claim that a live St. Louis network is active.

## Existing OG network core

- **OG-CORE** — transport adapter registration, discovery, link state and event observers.
- **OG-PATH** — policy-based selection of connected, explicitly authorized upstream candidates.
- **OG-MESH** — permitted local topology and shortest-path routing.
- **OG-TUNNEL** — ephemeral ECDH P-256 key agreement, HKDF-SHA-256 key separation, AES-256-GCM payload protection and replay rejection.
- **OG-Q** — pluggable entropy boundary. The current implementation uses classical Web Crypto and does not claim quantum hardware or quantum entropy.

Mode A uses an existing lawful upstream. Browser JavaScript cannot enumerate or control cellular/Wi-Fi radios, install kernel routes, create interfaces or prove an ISP path. A production transport adapter must run in an authorized host runtime and connect to an actual upstream interface.

CBRS remains disabled until required SAS authorization and deployment conditions are met. The software mesh and virtual links do not transmit RF.
