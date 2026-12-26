# CANIS Offline AI Core — Oblation Plan

## Scope and preserved foundation

This lane is based on `feature/cmake-canis-foundation`. It preserves the existing CANIS Alpha registry, C++11 core, companion IDs, provider-consent defaults, memory-consent defaults, Sett Gateway, and current deployment boundary. It does not merge, deploy, expose a network service, or mutate persistent companion data.

## Detach / improve / attach

- **Detach:** no existing CANIS provider or memory adapter is removed. The offline core is made independent of external providers by adding a local in-process bridge contract.
- **Improve:** make local communication bounded and sequence-checked; add deterministic signal analysis; separate entropy-source identity from entropy consumption; require a verifier before accepting a mutation proposal.
- **Attach:** local message bridge, signal laboratory, entropy-source interface, and append-only evolution proposal ledger.

## Offline network model

The bridge is an in-process message transport. It needs no Wi-Fi, cellular service, DNS, socket, server, or internet. It models network concepts—versioned frames, channels, sequence ordering, bounded queues, and explicit delivery—without pretending that a disconnected device has an external network path. A later local IPC adapter can implement the same contract using authenticated OS facilities.

## Signal and quantum interfaces

Signal analysis currently provides bounded sample validation, mean, RMS, zero-crossing count, dominant-frequency estimation, and moving-average filtering. It is deterministic and suitable for offline bench tests. It is not a medical or animal-wearable inference system.

Entropy is abstracted behind a provider contract. Test/software entropy is explicitly rejected for key material. OS CSPRNG or quantum hardware sources must be attested by a trusted host adapter before the interface accepts them. The current implementation does not claim to generate quantum entropy or verify a physical quantum device; those capabilities require a concrete, audited hardware adapter and independent validation.

## Self-sustaining evolution and IP protection

CANIS may generate and record proposals for permitted module evolution. It may not self-authorize installation, silently rewrite its own executable, or alter trust anchors, canonical language records, ownership records, security policy, or consent ledger. A host-supplied integrity verifier is mandatory. Accepted proposals are ledger entries only; a separate reviewed build/release step is required to activate a change.

Future IP protection adapters should provide encryption at rest, authenticated encryption in transit when transport exists, key separation, signed manifests, provenance, and owner-controlled export. No key-management or legal ownership guarantee is claimed by this scaffold.

## Validation gates

1. Compile with the existing C++11 toolchain.
2. Run offline core tests and existing CANIS tests.
3. Test malformed frames, queue exhaustion, sequence replay, invalid sample rates, NaN/Inf, and oversized signals.
4. Supply OS CSPRNG adapter and prove source attestation before key use.
5. Supply authenticated local IPC only if cross-process transport is needed.
6. Add signed build manifests and owner-controlled encrypted storage before claiming IP protection.
7. Require review and rollback before activating generated mutations.

## Status

The added interfaces and tests are a scaffold. No build, test, hardware entropy, encryption, cryptographic signature, or deployment result is claimed until verified in CI or a reproducible local build.
