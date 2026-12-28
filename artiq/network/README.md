# 7'OG Smoothware Network Core

This is the first software-only implementation of the 7'OG network control plane.

## Components

- **OG-CORE** — transport adapter registration, discovery, link state and event observers.
- **OG-PATH** — policy-based selection of connected, explicitly authorized upstream candidates.
- **OG-MESH** — permitted local topology and shortest-path routing.
- **OG-TUNNEL** — ephemeral ECDH P-256 key agreement, HKDF-SHA-256 key separation, AES-256-GCM payload protection and replay rejection.
- **OG-Q** — pluggable entropy boundary. The current implementation uses classical Web Crypto and explicitly does not claim quantum hardware or quantum entropy.

## Run locally

From the repository root with Node.js 20 or newer:

```sh
node tools/og-serve.mjs
```

Open:

```
http://127.0.0.1:8877/
```

The server binds to loopback only. It serves the local workroom; it does not expose a LAN service or create an ISP uplink.

Run the automated checks:

```sh
node --check artiq/network/og-console.mjs
node --test tools/test_og_network.mjs
```

## Mode A boundary

Mode A means the runtime uses an existing, lawful upstream connection. The current browser workroom runs virtual adapters and a local cryptographic self-test. Browser JavaScript cannot enumerate or control cellular/Wi-Fi radios, install routes, create kernel interfaces, or prove an ISP path. A production transport adapter must be implemented in an authorized host runtime and connected to an actual upstream interface.

The current tunnel module tests key agreement and authenticated encryption locally. Its ephemeral handshake does **not** authenticate a real peer identity and does not itself create a network socket. Before production use, add independently verified peer identity (for example, pinned signing keys or certificates), an authenticated signaling channel, key rotation, denial-of-service controls and external security review.

## Part 15 and CBRS

The mesh graph and virtual links are software test fixtures. They do not transmit RF. A real Part 15 adapter must use equipment and operating conditions that satisfy the applicable rules. CBRS remains a separate transport adapter and must remain disabled until its required SAS grant and deployment conditions are satisfied. No software state in this repository represents regulatory authorization.

## Design rules

- No adapter is assumed to be present.
- A path is eligible only when connected, explicitly authorized and marked as an internet upstream.
- Simulation data is marked as simulated.
- Local mesh routing does not imply internet reachability.
- Classical entropy is never labeled quantum.
- The existing seven-space ARTIQ Ɣơ manifest is preserved unchanged.
