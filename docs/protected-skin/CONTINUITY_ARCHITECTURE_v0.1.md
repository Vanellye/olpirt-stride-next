# Protected Skin — Continuity Architecture v0.1

Status: design baseline; not a deployed security product.
Branch: feat/protected-skin-continuity
Parent: feature/cmake-canis-foundation

## Purpose

Build two coordinated implementations:
1. Android-first standalone Protected Skin app.
2. 7'OG network-side Protected Skin policy subsystem.

Both share a versioned policy model, permission ledger, signed event schema, and conformance test vectors. Platform adapters remain separate. This document does not authorize production network changes, cellular transmissions, listeners, or device-wide enforcement.

## Governing invariants

- Least force; least privilege; explicit user intent; deny by default.
- No silent mutation, force-push, destructive cleanup, or automatic ban based solely on an unverified alert.
- Preserve original evidence and payloads; append corrections and analyst decisions as separate records.
- Fail closed for protected application traffic when policy or tunnel health is unknown, while preserving clearly documented emergency and recovery exceptions.
- Every consequential change is previewed and requires user confirmation.
- Distinguish proposed, simulated, authorized, attempted, completed, and independently verified states.
- Never claim that a relay makes a device physically unlocatable. Minimize precise location collection and disclosure; explain carrier, OS, emergency-service, and radio-network limits.
- No hidden surveillance, unauthorized access, retaliatory traffic, or interception of third-party communications.

## Shared control plane

### Intent Gate
A request is converted into a narrowly scoped capability:
- action and destination
- app/process identity where available
- data classes permitted
- duration and expiry
- selected transport policy
- location-data policy
- explicit user approval record

Unknown or out-of-scope actions are denied or held for approval.

### Permanent Light Switch
Represent network access as an explicit state machine:
- CLOSED: no protected app traffic permitted
- PREVIEW: proposed access shown; no connection opened
- AUTHORIZED: scoped capability issued
- ACTIVE: allowed traffic flowing through an approved path
- FROZEN: new flows denied; evidence retained
- RECOVERY: only signed recovery destinations and user-approved emergency exceptions allowed

Switching to CLOSED or FROZEN revokes app-issued capabilities and closes managed sessions. Android system-wide enforcement requires the user to enable Android's supported always-on VPN lockdown where available; ordinary apps cannot guarantee control over every OEM, modem, carrier, or privileged system path.

### Connection Body / Position Awareness
Inventory only supported, consented signals:
- interface and transport type
- active routes and DNS configuration
- VPN/tunnel state
- app-scoped sockets and connection summaries where OS APIs permit
- certificate and peer identity
- network changes, captive portal state, and policy drift

Do not imply omniscient awareness of every physical, radio, or carrier-side connection. Display unknown visibility explicitly.

### Location Privacy
- Request no location permission by default.
- Never collect precise coordinates for ordinary network protection.
- Keep location processing local when a user explicitly enables a location-dependent feature.
- Redact coordinates, cell identifiers, Wi-Fi BSSIDs, and sensitive route metadata from routine logs.
- Provide per-feature permission previews, retention controls, and explicit export confirmation.
- Do not use false-location claims as a security guarantee.
- Explain that carrier radio location, OS services, emergency calling, and other privileged mechanisms may still identify a device.

## Transport and fallback

- Primary path: authenticated private tunnel with modern AEAD and certificate/public-key validation.
- 5G fallback: use an approved cellular network only when the OS exposes it and policy permits; revalidate tunnel identity after every network handover.
- Sideline path: separate credentials, route table, policy scope, and endpoint allowlist; no implicit bridge to primary LAN.
- Dodger fallback: alternate approved endpoint/provider, not an attempt to evade legitimate controls.
- No downgrade to plaintext. No fallback when peer identity, key negotiation, or policy validation fails.
- Android implementation may use VpnService and supported network callbacks. Device-wide lockdown depends on Android user/system settings and OS support. Simultaneous multipath behavior is not assumed.
- 7'OG adapter must expose transport capabilities honestly and remain inactive until network authorization, equipment certification, and site/regulatory prerequisites are met.

## Cryptography

- Use reviewed platform cryptographic libraries and standard protocols; never invent a cipher.
- Design for hybrid post-quantum key establishment using standardized algorithms supported by the chosen TLS/VPN stack, with classical authentication and authenticated encryption.
- Version algorithms and negotiate only approved suites. Reject downgrade and unknown mandatory parameters.
- Protect private keys with Android Keystore / hardware-backed facilities when available; use separate keys for primary and sideline identities.
- Do not claim quantum-proof security. Record algorithm identifiers and migration state for crypto agility.

## Freeze Field, traps, and quarantine

- Tripwires are defensive, owned-environment decoys and integrity canaries; they do not exploit, infect, or retaliate against a source.
- A tripwire event records timestamp, policy ID, source observation, confidence, and a hash of preserved evidence.
- Freeze blocks new unauthorized flows and quarantines the implicated app/profile where OS controls permit.
- Quarantine is reversible. Permanent bans or app removal require explicit user approval and evidence review.
- Keep an allowlisted recovery path and visible manual release control.
- Avoid automatic blocking based on one weak signal; use confidence thresholds and multi-signal corroboration.

## Holographic skin interface

"Holographic" is a visual interaction metaphor, not a physical force field:
- layered connection map showing device, app, tunnel, route, and destination
- privacy halo that hides precise coordinates and sensitive identifiers
- visible boundary around approved traffic
- red/amber/green states with text labels and accessible alternatives
- decoy/tripwire markers shown only for controlled, authorized environments
- one-touch CLOSE and FREEZE controls, with confirmation for broad or disruptive actions

## Simulation and test plan

Run deterministic, offline simulations before device/network integration. Every test records build ID, policy version, fixture ID, expected result, observed result, and pass/fail.

1. Default closed: no capability means no protected flow.
2. Exact intent: only the requested destination and data scope are permitted.
3. Expiry: expired capability is rejected.
4. Revocation: closing the light switch invalidates active app-issued sessions.
5. Tunnel loss: no plaintext fallback; protected flows fail closed.
6. 5G handover: peer identity and policy are revalidated before traffic resumes.
7. Sideline isolation: sideline cannot reach primary private subnets unless explicitly authorized.
8. DNS drift: unexpected resolver is blocked or held for approval.
9. Captive portal: portal access is isolated and explicitly previewed; protected traffic remains closed.
10. Location redaction: test fixtures containing coordinates, cell IDs, and BSSIDs are redacted from routine logs.
11. Log integrity: original event payload remains byte-preserved; annotations are append-only.
12. Replay: duplicate or stale authorization tokens are rejected.
13. Downgrade: unsupported or weaker cryptographic negotiation is rejected.
14. Tripwire false positive: a single low-confidence event does not permanently ban or delete an app.
15. Quarantine recovery: authorized release restores only the approved scope.
16. Emergency exception: documented OS/emergency behavior is not falsely represented as controlled by the app.
17. Process restart: persisted policy defaults to safe state and validates integrity before reopening.
18. Clock skew: expired credentials remain denied when wall-clock confidence is insufficient.
19. Resource exhaustion: bounded queues, rate limits, and safe degradation preserve control-plane responsiveness.
20. Tamper detection: policy or binary integrity mismatch freezes protected access and preserves evidence.

## Release gates

A. Static review and threat model.
B. Unit tests for policy state machine, redaction, capability expiry, and event integrity.
C. Offline integration simulations for handover, tunnel loss, replay, DNS drift, quarantine, and recovery.
D. Android emulator validation with explicit VPN permissions and lockdown-state checks.
E. Physical-device validation on supported Android versions and OEM builds.
F. Independent security review and negative testing.
G. Separate 7'OG lab deployment using authorized equipment and isolated test endpoints.
H. Production readiness review; no automatic release from simulation success.

## Non-goals / claims prohibited

- No guarantee of invisibility, untraceability, or physical location concealment.
- No guarantee that an ordinary app can block every system, modem, carrier, emergency, or privileged path.
- No autonomous "self-awareness" beyond enumerated, permissioned telemetry.
- No live ISP launch, CBRS operation, radio transmission, or listener without applicable authorization and hardware.
- No claim of post-quantum protection until the actual deployed protocol and library are verified.

## Current implementation status

- Architecture specification only.
- No Android APK, VPN service, 7'OG network daemon, cryptographic transport, tripwire, or live route has been built or deployed by this commit.
- No simulations or device tests are claimed as executed.
- Next implementation slice: platform-neutral policy state machine plus offline test harness; then Android VpnService adapter behind explicit user opt-in.
