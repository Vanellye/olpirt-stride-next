# 7'OG Offline-First Network Architecture

**Status:** Architecture baseline / implementation plan  
**Date:** 2026-12-31  
**Branch:** `work/7og-offline-first-architecture-20261231`  
**Parent:** `feature/7og-smoothware-network-core`

## 1. Objective

Build a 7'OG network that remains useful without an ISP, cellular carrier, WhatsApp, or cloud controller, while retaining optional online, sideline, and hybrid connectivity. Offline operation is the first acceptance target. Existing verified work is preserved; this branch adds an isolated architecture record and does not rewrite canonical source or merge into the parent branch.

## 2. Operating environments

- **Offline:** Local device-to-device communication over supported Wi-Fi, Wi-Fi Direct, Bluetooth, or Ethernet links. Local storage, identity, admission, messaging, and audit functions must not require WAN access.
- **Online:** Optional transport over an existing ISP or cellular connection. Provider access is treated as an untrusted bearer.
- **Sideline:** Independently managed local mesh and, where lawfully authorized, private radio pathways. Radio adapters remain disabled until equipment, spectrum, site, and regulatory prerequisites are satisfied.
- **Hybrid:** Multiple independently evaluated transports carrying the same authenticated 7'OG message envelope. Failover is permitted only between authorized transports.

No offline mesh is assumed to provide global internet reachability. Wide-area communication requires a reachable peer, gateway, or independently provisioned bearer.

## 3. Logical components

- **OG-CORE:** Stable network identity, policy enforcement, membership, authorization, and lifecycle.
- **OG-IDENTITY / OG-ADMISSION:** Device identity, invitation verification, revocation, and explicit membership consent.
- **OG-KEYS:** Key generation, storage, rotation, revocation, and separation. Private keys must not be transmitted through WhatsApp or ordinary message channels.
- **OG-MESSAGE:** Authenticated bidirectional application messaging and delivery state.
- **OG-STORE:** Encrypted local persistence with bounded retention and explicit deletion/export policy.
- **OG-SYNC:** Controlled store-and-forward synchronization with conflict handling, deduplication, expiry, and replay resistance.
- **OG-AUDIT:** Append-only, tamper-evident security and lifecycle events without logging plaintext secrets.
- **OG-RECOVERY:** Safe restart, interrupted-transfer recovery, revocation propagation, and controlled resynchronization.
- **OG-PATH:** Transport capability discovery, eligibility evaluation, health measurement, and route selection.
- **OG-MESH:** Authorized peer discovery and bounded multi-hop forwarding.
- **WILL:** Unified bearer interface that carries the authenticated envelope across independently managed adapters.
- **OG-TUNNEL / OG-Q:** Protected transport and cryptographic agility, including reviewed post-quantum options when interoperable and supported.
- **WhatsApp gateway:** Optional external management and notification adapter. It is not part of the offline data plane and must not be required for local network operation.

## 4. Trust boundaries and message flow

1. A node creates or loads its locally protected identity.
2. Admission verifies a valid invitation and authorization policy before enabling membership.
3. Sender and recipient establish an authenticated session using reviewed protocols and independently protected keys.
4. The application creates an envelope containing protocol version, network and endpoint identifiers, session identifier, message identifier, sequence/replay data, expiry, policy metadata, ciphertext, and authentication material.
5. A transport adapter carries the envelope without receiving plaintext or authority to alter network policy.
6. The recipient authenticates, checks replay/expiry/policy, decrypts, and records delivery state.
7. Store-and-forward peers retain only encrypted envelopes, enforce hop/size/expiry limits, and cannot impersonate endpoints.
8. Reconnection triggers policy-checked synchronization; no transport restoration silently changes membership or trust.

Use established, reviewed cryptographic protocols and libraries. Do not invent a cipher, signature scheme, key exchange, or packet-authentication construction. Algorithm selection requires a separate threat model and interoperability review.

## 5. Transport adapter contract

Each adapter should expose a narrow capability contract:

- transport identifier and implementation version;
- supported link types and platform requirements;
- local/remote reachability observations;
- authenticated peer binding where supported;
- MTU, bandwidth, latency, loss, and power observations;
- encryption and integrity properties (without assuming the bearer provides end-to-end security);
- authorization state and regulatory eligibility;
- connect, send, receive, suspend, close, and health operations;
- structured error and provenance reporting.

An adapter cannot grant membership, export private keys, weaken end-to-end protection, or enable another adapter. Unknown or unverified adapters remain quarantined.

## 6. Path eligibility and failover

Evaluate in this order:

1. authorization and policy compliance;
2. peer and session authentication;
3. integrity and security capability;
4. route reachability;
5. freshness and health;
6. latency, loss, capacity, power, and cost.

Signal strength alone is never sufficient. Maintain session continuity only where the transport and protocol support it; otherwise perform a fresh authenticated session and resume application delivery using message identifiers and replay-safe state. Fail closed when no eligible path exists, while preserving local offline functions.

## 7. Isolation and governance

- Separate private identity/key material, operational telemetry, public information, and quarantine.
- Default-deny unknown nodes and unapproved forwarding.
- Require explicit user consent for membership, location, recording, export, and data sharing.
- Keep management/control-plane access separate from application data-plane forwarding.
- Preserve source, branch ancestry, test evidence, and provenance.
- Quarantine defective or unverified components; do not delete canonical work merely because a component currently fails.
- Changes to trust policy, key lifecycle, radio state, or external connectivity require authorization and auditable evidence.
- WhatsApp commands are requests to a constrained gateway, never direct shell execution. Apply sender authentication, command allowlists, replay protection, rate limits, and explicit approval for consequential actions.

## 8. WhatsApp integration boundary

Use the official WhatsApp Business Platform only as an optional online interface for notifications, status requests, approved build requests, and human-reviewed operations. The gateway must not accept arbitrary code execution, secrets, raw private keys, or unrestricted network-control commands. When WhatsApp or its upstream internet path is unavailable, local administration and network functions continue.

## 9. Delivery sequence

### Phase A — Offline foundation
1. Define the identity, invitation, revocation, and consent state model.
2. Define message/session lifecycle and storage interfaces.
3. Implement two-node local communication over one supported local bearer.
4. Add encrypted persistence, replay protection, and delivery recovery.
5. Add a second local bearer and verify transport independence.
6. Add authorized multi-hop store-and-forward only after two-node behavior is verified.

### Phase B — Online compatibility
1. Add ISP and cellular adapters behind the same narrow contract.
2. Treat upstream providers as untrusted transport.
3. Verify WAN loss does not interrupt local services or weaken policy.
4. Verify synchronization after restoration.

### Phase C — Sideline readiness
1. Inventory actual radios, frequencies, firmware, certifications, site conditions, and operator responsibilities.
2. Keep radio transmission disabled until legal and technical authorization is confirmed.
3. Add a radio adapter in quarantine and test with simulation or lawful conducted/bench methods.
4. Enable field tests only after all approvals and safety gates pass.

### Phase D — Hybrid and management
1. Implement WILL path scoring and safe failover.
2. Add OG-TUNNEL and cryptographic-agility profiles after review.
3. Add WhatsApp as a nonessential management adapter.
4. Test provider outage, gateway outage, path switching, revocation, and recovery.

## 10. Independent verification gates

- **G1 Identity:** two devices establish distinct, verifiable identities offline.
- **G2 Admission:** valid invitation succeeds; missing, expired, revoked, or replayed invitations fail.
- **G3 Messaging:** authenticated bidirectional ciphertext delivery succeeds over a local link.
- **G4 Integrity:** modified, replayed, expired, misaddressed, and out-of-policy messages are rejected.
- **G5 Isolation:** forwarding nodes cannot read payloads or access endpoint private keys.
- **G6 Offline continuity:** disable WAN and WhatsApp; local messaging and administration remain functional.
- **G7 Recovery:** power loss, link loss, duplicate delivery, and partial transfer recover without silent data corruption.
- **G8 Synchronization:** WAN restoration does not bypass consent, admission, revocation, or conflict policy.
- **G9 Path failover:** a failed transport is replaced only by another eligible, authorized transport.
- **G10 Build evidence:** independent build verification, test output, dependency inventory, and artifact hashes are retained.
- **G11 Radio readiness:** transmission remains disabled until spectrum, equipment, site, and regulatory approvals are documented.

A phase is not complete based on compilation alone. Record exact environment, test procedure, result, artifact digest, and unresolved limitations. A failed gate quarantines the affected component and blocks dependent promotion.

## 11. Non-goals and explicit limitations

- This architecture does not claim that a software-only device can create licensed cellular spectrum or bypass an ISP's physical infrastructure.
- Mesh connectivity does not guarantee internet access or global reachability.
- WhatsApp cannot deliver messages when its required internet path is unavailable.
- Cryptographic strength, post-quantum security, radio eligibility, and production readiness must be established through implementation-specific evidence.
- No radio listener, public endpoint, or open membership service is authorized by this architecture document.

## 12. Promotion rule

Keep this architecture branch isolated. Promote implementation components only after source review, independent build verification, security testing, provenance checks, and explicit authorization. Preserve the parent branch and all canonical records unchanged.
