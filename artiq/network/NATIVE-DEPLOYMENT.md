# 7'OG native deployment path (Termux-first)

## Decision

The Vercel/virtual-hosting path is not the deployment target for the 7'OG network runtime. This branch uses a native host deployment: Node.js on the operator-controlled device, loopback control plane, explicit bearer authentication, and separately enrolled transport adapters. The web workroom is optional diagnostics only.

No cloud build/deployment provider is required to run the local core. CI remains a source-validation mechanism; it is not the production host.

## Runtime topology

```
Android / Termux (aarch64)
  ├─ 7'OG local workroom :8877 (loopback, optional)
  ├─ OTI headless control :8878 (loopback, authenticated, read-only)
  ├─ OTI-FABRIC (authorized adapter registry and expiring leases)
  │    ├─ cellular adapter (Android ConnectivityManager bridge; status only initially)
  │    ├─ Wi-Fi adapter (Android ConnectivityManager bridge; status only initially)
  │    └─ Ethernet adapter (host interface bridge; status only initially)
  ├─ OTI-QUANTUM-PEER (pinned TLS carrier + ML-DSA identity + hybrid KEM)
  └─ OG-PATH (policy selection; never creates routes by itself)
        └─ explicitly authorized upstream / carrier data session
```

The Android network bridge reports interface availability and validated network state. It does not silently change APNs, select a SIM, alter carrier settings, enable radios, install routes, or bypass carrier provisioning. Cellular data requires an active SIM/eSIM, carrier subscription, APN configuration supplied by the carrier, Android's permission-granted default data network, and a reachable upstream. Termux alone cannot grant itself privileged radio or routing control.

## Native Termux installation

Run from the existing repository checkout; do not clone over it or move seed stores.

```sh
pkg update
pkg install nodejs-lts git curl iproute2
node -v
node -p 'process.arch'
```

Node must satisfy the repository's required runtime version. The current hybrid KEM implementation requires Node 24.7+ and the required crypto APIs; verify with `node tools/oti-capabilities.mjs`.

Before starting anything:

```sh
node tools/oti-termux-preflight.mjs
```

The preflight is read-only. It checks Node version, aarch64 detection, required source files, local port occupancy and crypto capabilities. It does not stop processes or change device/network settings.

## Start local services manually

Use separate Termux sessions. Do not start a second copy if the preflight reports a port is already occupied.

Session A (optional workroom):

```sh
node tools/og-serve.mjs
```

Session B (headless control):

```sh
export OTI_API_TOKEN="$(node tools/oti.mjs token)"
node tools/oti.mjs serve
```

Keep the token in the current shell session; do not paste it into chat, commit it, put it in command history, or expose it in logs. If an existing listener rejects a token, identify its PID and startup environment first. Do not kill it blindly.

Validate:

```sh
curl -fsS http://127.0.0.1:8877/healthz
curl -fsS http://127.0.0.1:8878/healthz
curl -fsS -H "Authorization: Bearer $OTI_API_TOKEN" http://127.0.0.1:8878/v1/status
```

These checks prove local process health and local authentication only. They do not prove public internet connectivity, packet forwarding, carrier data, or a live ISP.

## Real bearer attachment sequence

1. Android native bridge obtains read-only `ConnectivityManager` state for the currently available network and its transport capabilities. Start with status-only observation.
2. Operator confirms carrier subscription, active data SIM, APN supplied by carrier, data allowance, and Android's active default network. No automated APN or SIM changes.
3. A host transport adapter binds only to the OS-provided network handle using supported Android APIs. Termux's ordinary Node process cannot assume access to protected network handles.
4. OTI-FABRIC receives a signed, expiring adapter offer with medium, capacity estimate, expiry, and explicit upstream authorization.
5. OTI-PEER/OTI-QUANTUM-PEER connects only to a configured peer endpoint with CA validation, certificate pin, enrolled ML-DSA identity and hybrid handshake.
6. Persistent anti-replay/custody state is committed atomically before acknowledging accepted messages.
7. A narrowly scoped connectivity probe validates DNS, TLS, route reachability and an operator-approved endpoint. Report each layer separately.
8. Only after peer, route, policy, rollback and device tests pass may a separately reviewed forwarding adapter be enabled. This repository's provider control plane is not yet a packet-forwarding gateway.

## Ablation-based blocker workflow

Use the read-only ablation inventory to locate unresolved dependencies and behavior entry points. Preserve the original payload and content hashes. A proposal may isolate a blocker, but must not detach or replace a component until target resolution, two trusted Ed25519 signatures over the exact proposal, contract tests, consumer analysis, and explicit rights-holder authorization are all satisfied. No seed data is included in network deployment experiments unless separately authorized.

## Release gates

- [ ] Node and crypto capabilities verified on the target device.
- [ ] Both local services have one identified owner process each.
- [ ] Authenticated headless status succeeds using the same token that started the process.
- [ ] Android bridge reports actual active transport and validated connectivity.
- [ ] Carrier-provisioned data session is live.
- [ ] Configured upstream peer is reachable and authenticated.
- [ ] Persistent replay/custody state survives process restart and is fault-tested.
- [ ] Route policy, rollback and fail-closed behavior are tested.
- [ ] No seed, identity, attribution, or rights records were altered.
- [ ] Independent target-device validation is attached to the release record.

Until all applicable gates are checked with device evidence, status remains `local-only` or `adapter-ready`, never `live-internet`.
