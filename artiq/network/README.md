# 7'OG Smoothware Network Core + OTI

This branch contains the software-only network foundation and the OTI (7'OG Transient Internet) evolution.

## Run locally

From the repository root with Node.js 20 or newer:

```sh
node tools/og-serve.mjs
```

Open the ARTIQ network workroom at `http://127.0.0.1:8877/`.

Open the OTI workroom at any of these stable routes:

```
http://127.0.0.1:8877/workroom
http://127.0.0.1:8877/oti
http://127.0.0.1:8877/transient.html
http://127.0.0.1:8877/artiq/transient.html
```

Health check: `http://127.0.0.1:8877/healthz`.

The server binds to loopback only. It does not expose a LAN service, activate a radio, create an ISP uplink or enable live subscriber traffic. The root and ARTIQ Vercel configs also redirect /workroom and /oti to the correct page whether the hosted project root is the repository or the artiq directory. Vercel SSO protection remains enabled.

## OTI foundation

- **OTI-FABRIC** — expiring contact leases, authorized upstream selection and adapter boundaries.
- **OTI-DTN** — bounded store-and-forward queue with TTL, payload digests, custody leases, retries and acknowledgements. The base queue is memory-backed.
- **OTI-SECURE-DTN** — signs outbound messages before queueing and verifies inbound messages against operator-enrolled Ed25519 keys. Replay state is committed on accepted acknowledgement. Queue and replay state remain memory-backed in this prototype.
- **OTI-ENVELOPE** — signed payload identity, content type, expiry, key fingerprint and digest.
- **OTI-PEER** — explicit-address mutual-TLS 1.3 peer transport with certificate pinning, signed-envelope verification, bounded length-prefixed frames and replay protection. It does not scan for peers; credentials, CA trust and peer pins must be supplied by the operator.
- **OTI-PEER** — explicit-address mutual-TLS 1.3 peer transport with certificate pinning, Ed25519 envelope verification, bounded length-prefixed frames and replay protection. It does not scan for peers; credentials, CA trust and peer pins must be supplied by the operator.
- **OTI-BROADCAST** — authorized source ingestion with provenance. It does not intercept private transmissions or bypass access controls.
- **OTI-PROVIDER** — service plans, subscriber states and authorization-gated provisioning. It is not yet a packet-forwarding gateway, billing platform, routing system or complete ISP.
- **OTI-WORKROOM** — local simulation UI with explicit simulation-only labeling.

## Verification

```sh
node --check tools/og-serve.mjs
node --test tools/test_og_serve.mjs
node --test tools/test_og_network.mjs
node --test tools/test_oti_network.mjs
node --test tools/test_oti_envelope.mjs
node --test tools/test_oti_peer.mjs
node --test tools/test_oti_secure_dtn.mjs
node --test tools/test_oti_peer.mjs
```

## Security and service boundaries

- A path is eligible only when connected, explicitly authorized and marked as an internet upstream.
- A transient contact is an expiring opportunity, not a guarantee of reachability.
- Queue custody is not delivery; a valid authenticated receipt is required before acknowledging an item.
- Sender signatures are verified against operator-enrolled public keys; caller-provided verification flags are not trusted.
- Peer transport requires mutual TLS 1.3, certificate-chain validation and explicit peer certificate pins.
- Classical cryptography, semantic encodings and virtual adapters are not quantum transmission.
- The Ɣơ semantic layer can enrich and structure information; it does not exceed physical channel capacity.
- Physical connectivity still requires authorized fiber, copper, cellular, Wi-Fi, CBRS or other actual bearer infrastructure and its applicable approvals.
- St. Louis is the initial deployment geography, not a claim that a live St. Louis network is active.

## Existing OG network core

- **OG-CORE** — transport adapter registration, discovery, link state and event observers.
- **OG-PATH** — policy-based selection of connected, explicitly authorized upstream candidates.
- **OG-MESH** — permitted local topology and shortest-path routing.
- **OG-TUNNEL** — ephemeral ECDH P-256 key agreement, HKDF-SHA-256 key separation, AES-256-GCM payload protection and replay rejection. Its current handshake is not peer-identity authentication.
- **OG-Q** — pluggable entropy boundary. The current implementation uses classical Web Crypto and does not claim quantum hardware or quantum entropy.

Mode A uses an existing lawful upstream. Browser JavaScript cannot enumerate or control cellular/Wi-Fi radios, install kernel routes, create interfaces or prove an ISP path. A production transport adapter must run in an authorized host runtime and connect to an actual upstream interface.

CBRS remains disabled until required SAS authorization and deployment conditions are met. The software mesh and virtual links do not transmit RF.
