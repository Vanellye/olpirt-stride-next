# 7'OG Zero-Droppage Quarantine, Revocation and Dream Governance

Status: implementation contract on an isolated feature branch. This is not authorization to disable every process, revoke every identity, delete data, or disconnect devices.

## Governing intent

Preserve the user's saved intent, original payloads, provenance, consent, canonical records, and the ability to understand what happened. "Zero droppage" means no silent loss of evidence or intent. It does not mean retaining malicious execution privileges. "Skurge" is the quarantine boundary: untrusted material is held, inspected and dispositioned without being executed or allowed to influence trusted state.

## The clean-room lifecycle

`DISCOVERED -> INVENTORIED -> QUARANTINED -> REVERSE_ENGINEERED -> REVIEWED -> APPROVED / REJECTED -> ATTACHED / REVOKED -> VERIFIED`

- DISCOVERED: identify an app, agent, bot, plugin, adapter, process, service, scheduled job, webhook, credential, route, or background worker.
- INVENTORIED: record owner, purpose, executable/artifact digest, version, parent process, permissions, network destinations, data access, persistence mechanism, dependencies, and last observed activity.
- QUARANTINED: suspend its capability grants and outbound access where authorized; preserve the original bytes, configuration, logs, and event context. Do not run the suspect artifact to learn what it does.
- REVERSE_ENGINEERED: map static dependencies, entry points, declared and observed effects, data transformations, trust roots, hidden assumptions, and unknowns. Distinguish fact, inference, and unresolved question.
- REVIEWED: RRS findings are evidence references, not verdicts. A human reviewer confirms scope, risk, and intended outcome.
- APPROVED: attach only a signed, versioned adapter manifest with least-privilege capabilities and bounded resources.
- REJECTED: revoke the relevant trust grant or identity with a signed, scoped record. Keep the original artifact and its receipts.
- VERIFIED: check that isolation, revocation, recovery, and data custody behaved as specified.

## What "purge" means here

The default operation is **capability purge**, not evidence destruction:
1. Remove unapproved execution, network, filesystem, device, and secret-access grants.
2. Disable autostart, schedulers, webhooks, and background activation only for the specifically identified subject and only after authorization.
3. Revoke the subject's credentials and sessions at their actual issuer; record each result. A local deny-list alone is not issuer-side revocation.
4. Preserve immutable evidence, saved intent, source lineage, and recovery material in access-controlled storage.
5. Keep a tombstone/revocation receipt so the identity cannot silently re-enroll.
6. Delete retained payloads only under a separate retention/legal policy and explicit authorization.

Never run a blanket "kill all bots" or "delete all integrations" command. That can destroy the very evidence and continuity the project is designed to preserve, and may disable unrelated user-owned services.

## Revocation is not punishment

Revocation is a scoped trust-state transition:
- identify the exact principal, key, adapter version, or capability grant;
- record authority, reason, scope, effective time, expiry (if any), and evidence references;
- sign the revocation record with an authorized operator key;
- distribute it through the receipt channel;
- enforce it at every relevant verifier and reject stale or replayed credentials;
- preserve the previous state and proof of enforcement.

Do not infer malicious intent from an unfamiliar name, unusual telemetry, or a single heuristic. Use labels such as `unknown`, `unverified`, `suspicious-indicator`, or `confirmed-policy-violation` with evidence and confidence.

## Persistent continuity

Every significant transition creates a receipt:
- adapter discovered / verified / attached / quarantined / revoked;
- claim challenged / corrected / re-evaluated;
- network route planned / approved / changed / rolled back;
- service started / stopped / recovered;
- key enrolled / rotated / revoked;
- snapshot captured / restored / integrity-checked.

Receipts form a local append-only hash chain. Hashes detect changes; they do not prove who authored a record. Production deployment must add signed receipts, protected key custody, durable backup, restore drills, independent time evidence, access controls, and storage monitoring. The first implementation is local persistence, not yet production distributed consensus.

## Dream Evaluator — no false ascension

The evaluator measures progress across dated evidence snapshots. It displays:
- gate coverage;
- independently verified artifacts;
- independent test count;
- unresolved critical unknowns;
- detected regressions;
- score and score delta;
- evidence lineage for each point.

The graph preserves climbs, plateaus, and declines. It never fabricates a monotonic curve, hides a failed gate, or changes historical points. A regression freezes promotion until explained and corrected. A high score is not a deployment authorization or a substitute for safety review.

## Graph contract

Each node identifies a versioned artifact, adapter, claim, gate, service, identity, or evidence item. Each edge identifies a dependency, authority, data flow, transport, receipt lineage, or replacement relation. Every edge includes evidence and confidence. Unknown edges are first-class nodes/edges, not silently omitted.

Recommended views:
1. Dependency and cut-set graph (RRS + OTI).
2. Trust and capability graph (adapter registry + PONS).
3. Data custody and receipt graph (NOTIFY + persistent ledger).
4. Route and bearer graph (AETHER + LUX + OTI).
5. Progress graph (Dream Evaluator).
6. Recovery graph (VITALS + OBLATION).

## Required attachment contracts

- RRS: read-only claim auditor; static findings must remain distinguishable from runtime validation.
- OTI / OBLATION: dependency graph, dry-run cut sets, replacement proposals, rollback evidence.
- Adapter Registry: Ed25519-signed manifests, explicit capabilities, schema versions, artifact digest, resource ceilings, data classification, health contract, disabled-by-default state.
- NOTIFY: durable receipt ingestion, idempotency keys, replay protection, delivery acknowledgements.
- PONS: signed invitations, human approval, durable nonce consumption, key rotation and revocation.
- ASHU: loopback-first ingress, client identity, endpoint allow-list, connection ceilings and health probes.
- Route/libbox: dry-run plans, DNS/IP leak tests, route-change approval and rollback.
- SAS/CPI: authority-bound radio permissions; never a hidden prerequisite for non-radio bearers.
- LUX: wavelength-independent optical measurement and link contract; physical safety and calibrated link tests.
- AETHER: select only measured, permitted bearers; never silently downgrade security or invent reachability.
- VITALS: resource and health measurements with provenance, freshness, uncertainty and thresholds.
- Genesis: offline-capable local authority, signed policy, recovery root, operator-visible state.

## APK and service betterment matrix

| Surface | Invention | Required evidence before release |
|---|---|---|
| Genesis38 Companion | Local-first control center with signed policy and offline recovery | APK signature, 16 KB alignment, permission review, device smoke test, backup/restore |
| ORCHID / ERIA | User-controlled file bridge with content-addressed quarantine and saved-intent receipts | SAF scope tests, path traversal tests, MIME/content validation, no implicit execution |
| Buddy Android / CANIS | Agent capability broker with per-agent scopes, visible execution plan, stop control and receipt trail | JNI/NDK ABI tests, encrypted storage tests, permission diff, offline tests, physical-device acceptance |
| 7'OG OTI | Bearer-neutral secure envelope and persistent custody receipts | replay, identity, queue bounds, upstream-loss and restore tests |
| LUX | Modular optical front ends, wavelength-neutral measurement contract | calibrated physical link, BER/latency/power, exposure and equipment safety |
| PONS | Invite-only identity with durable revocation and anti-replay | signature verification, nonce atomicity, expiry, revocation propagation |
| AETHER | Multi-path decision engine with policy and cost/energy/resource constraints | deterministic decision fixtures, failover tests, no-upstream state, downgrade prevention |
| VITALS / OBLATION | Self-audit, containment, recovery and lineage | fault injection, cut-set simulation, signed recovery receipts, restore drill |

## Threefold Ascension measures

- GAS: throughput per watt, memory/CPU bounds, queue health, capacity, graceful degradation.
- MIND STATE: claim accuracy, unresolved unknowns, diagnostic quality, test coverage, correction time.
- SOULSHIP: consent integrity, identity continuity, lineage completeness, interoperability, user control.

## Release and autonomy boundary

A component may inspect, measure, report, or propose within its granted scope. It may not grant itself new capabilities, approve its own findings, revoke unrelated identities, silently change routes, or promote itself. Humans retain authority over destructive, external, or irreversible actions. All unverified attachments remain disabled by default.
