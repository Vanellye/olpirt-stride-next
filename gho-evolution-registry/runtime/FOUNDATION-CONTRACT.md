# Ɣơ Living Runtime Foundation Contract

**Record:** GHO-RUNTIME-FOUNDATION-2026-12-29  
**Stream:** Programming (Ɣơ-LANG)  
**Status:** Proposed design contract; not implemented or normative  
**Compatibility:** Additive documentation only; no language, encoding, ABI, or fixture changes

## 1. Purpose and non-goals

This document stages a bounded runtime design for later implementation in native Ɣơ source using the `.og` extension. It defines acceptance boundaries for deterministic phase scheduling, typed capabilities, fault containment, provenance, adaptive defensive testing, recovery, resource homeostasis, and cryptographic agility.

This record does not claim that any of these mechanisms is deployed. It does not define new syntax, a canonical alphabet, byte assignments, a decoder, a wire format, or a new exchange profile. It does not authorize execution, network access, device access, or autonomous side effects.

The existing bootstrap is evidence of a limited compiler path, not evidence of a complete runtime or effect system. Implementation must wait until compiler and backend support are demonstrated by source and tests.

## 2. Preservation and version boundaries

The runtime is a programming-stream concern. It must not silently reinterpret or mutate:

- OG/0;
- unresolved Ɣơ/1, including the recovered 11-bit primitive and unresolved text codebook;
- Ɣơ/2;
- nibble-pair profiles;
- exchange profiles;
- literary and reference profiles;
- historical decoders, canonical alphabets, or original byte fixtures.

Every executable artifact must identify its programming profile explicitly. The `.og` extension alone is not a profile identifier. Profile metadata and version identifiers must remain distinct from runtime version identifiers.

Any cross-stream proposal must list each affected stream and provide a separate compatibility assessment. Unknown provenance or a failed integrity check blocks promotion.

## 3. Deterministic 12-hour phase schedule

### 3.1 Contract

The intended daily cycle has two equal phases:

- **HARD_WORK:** 43,200 seconds.
- **SOFT_WORK:** 43,200 seconds.

A schedule is anchored to an explicitly configured UTC epoch (E). For a trusted UTC instant (t), let (d = t - E), measured in whole seconds, and let (p = d \bmod 86,400), using a non-negative modulo operation.

- (0 \le p < 43,200) resolves to HARD_WORK.
- (43,200 \le p < 86,400) resolves to SOFT_WORK.

The epoch and schedule version are configuration inputs, not hidden defaults. A schedule record must include the epoch, UTC basis, cycle length, phase lengths, and contract version. Daylight-saving changes do not alter this UTC cycle.

### 3.2 Clock discipline and restart

Wall-clock time is used to map a new process start to the configured cycle. During a running process, monotonic elapsed time is used to advance the phase and measure deadlines; a wall-clock correction must not cause a phase to run twice or reverse silently.

A checkpoint must contain the schedule version, epoch identity, last accepted phase/window identifier, monotonic/wall-clock reconciliation metadata, and integrity metadata. The concrete authenticated storage provider is not yet selected.

On restart, resume only if the checkpoint integrity is valid and the wall-clock reconciliation is within a configured, reviewed tolerance. If time trust, checkpoint integrity, or schedule identity is ambiguous, hold scheduled work and require an explicit recovery decision. Never guess a phase or replay a missed job automatically.

### 3.3 Idempotency and authority

A phase is a scheduling classification, not an authorization grant. A job must separately pass its capability, consent, resource, and policy checks.

Each job invocation must have a stable idempotency key derived from the schedule version, phase-window identifier, job identity, and invocation identity. Duplicate delivery must be rejected or safely deduplicated. Missed windows are recorded as missed; they are not silently caught up.

The scheduler must expose a pure phase-resolution operation conceptually equivalent to:

`phase_at(schedule, trusted_utc_instant) -> Phase`

It must not perform I/O, execute jobs, grant capabilities, or mutate persistent state.

## 4. Typed capability boundaries

The current bootstrap does not establish a capability or effect type system. Until one is implemented and enforced by every supported backend, privileged operations remain outside the executable language subset.

The future contract requires:

1. Explicit effect declarations for operations that can access files, devices, networks, credentials, processes, or persistent state.
2. Explicit capability parameters; no ambient authority or implicit global access.
3. Capability values scoped to a principal, resource, operation, purpose, and bounded lifetime.
4. Explicit consent/approval evidence where policy requires human authorization.
5. Revocation and expiry checks at the point of use, not only at process start.
6. Equivalent type-checking and runtime enforcement across every backend.
7. Deny-by-default behavior for unknown effects, missing capabilities, malformed grants, or unrecognized profile versions.

Comments, source annotations, compiler flags, or schedule phase labels are not authorization. A capability contract must not be considered implemented merely because documentation or a parser accepts an annotation.

## 5. Fault containment

Runtime components must be separated into fault domains with explicit inputs, outputs, resource ceilings, and failure states. A fault in one job or plugin must not corrupt the scheduler, provenance ledger, checkpoint store, or unrelated jobs.

Required properties:

- bounded memory, CPU, file, and execution-time budgets;
- no implicit shared mutable state across fault domains;
- validated message boundaries and versioned interfaces;
- cancellation and timeout propagation;
- quarantine of a failing component without suppressing its evidence;
- no automatic retry of non-idempotent or side-effecting work;
- bounded retry with backoff only for operations declared safe to retry;
- a fail-closed path for integrity, authorization, and provenance failures.

Quarantine is containment, not deletion. Preserve the original input and diagnostic evidence under the applicable privacy and retention policy.

## 6. Provenance and audit evidence

Every consequential runtime event should carry a structured provenance envelope. The schema is a proposal and must be versioned before use. At minimum, the conceptual record includes:

- event and schema identifiers;
- source revision and build identity;
- runtime and programming-profile versions;
- component/job identity;
- parent event or causal reference;
- input/output content digests where lawful and appropriate;
- capability and approval references (never raw secrets);
- phase-window and idempotency identifiers;
- timestamps plus clock-trust status;
- result, failure class, and recovery action;
- signer/key identifier and verification status when signatures are available.

Preserve original payloads as immutable evidence where policy permits. Do not place credentials, private keys, tokens, or unnecessary personal data in provenance records. A digest alone does not establish human accountability or source identity. Until independently verifiable signing and key lifecycle controls exist, label source attribution as unverified rather than implying non-repudiation.

Missing parentage, invalid signatures, digest mismatch, or unclear source identity blocks promotion and sensitive recovery.

## 7. Adaptive defensive testing

Testing may adapt its emphasis based on observed failures and changed code paths, but test selection must remain bounded, reviewable, and non-destructive.

Required test classes:

- deterministic unit and boundary tests;
- parser, type-checker, and backend conformance tests;
- fault injection for timeout, cancellation, process restart, and storage failure;
- malformed input and resource-exhaustion tests in isolated environments;
- property-based tests with recorded seeds and minimized failing cases;
- differential backend tests where equivalent backends exist;
- compatibility tests for historical fixtures and profile separation;
- security regression tests for capability revocation and confused-deputy attempts.

Test results must identify the source revision, toolchain inputs, environment, seed, and test suite version. Adaptive testing must not execute untrusted input on a host with credentials, network privileges, or access to user data. A failed integrity or compatibility gate blocks promotion.

## 8. Recovery and checkpointing

Recovery must be explicit and state-machine driven. A proposed lifecycle is:

`RUNNING -> QUIESCING -> CHECKPOINTING -> RECOVERABLE`

On fault:

`RUNNING -> CONTAINED -> EVIDENCE_PRESERVED -> RECOVERY_REVIEW`

Recovery must validate checkpoint schema/version, integrity, provenance, and compatibility before state is restored. Partial or unknown checkpoints must not be treated as valid. Rollback targets must be immutable, identified by digest, and retained until a later verified checkpoint is accepted.

No recovery path may silently replay external side effects. Side-effecting operations require idempotency support or explicit human reconciliation.

## 9. Resource homeostasis

The runtime should maintain configured resource budgets and use measured pressure to reduce optional work before critical integrity and safety functions are affected.

The initial contract requires:

- per-component CPU, memory, storage, and concurrency budgets;
- reserved capacity for scheduler, checkpoint, and provenance integrity functions;
- backpressure rather than unbounded queues;
- admission control before starting optional work;
- graceful degradation and deterministic shedding priorities;
- recovery hysteresis to avoid rapid oscillation;
- observable metrics with units, sampling windows, and provenance.

Resource pressure must never cause capability checks, integrity checks, or audit recording to be skipped. The numeric thresholds and control algorithm remain deployment-specific proposals until measured on supported targets.

## 10. Cryptographic agility

The runtime must not hard-code a single cryptographic provider or silently downgrade algorithms. A future crypto interface must use explicit algorithm identifiers, parameter sets, key identifiers, policy versions, and negotiation rules.

The design must support provider replacement, key rotation, revocation, algorithm deprecation, and mixed-version migration without rewriting historical evidence. Unknown algorithms and unapproved downgrade paths fail closed.

Post-quantum integration is a future compatibility target, not a current implementation claim. Candidate standards to evaluate include ML-KEM for key establishment and ML-DSA or SLH-DSA for signatures, subject to current standards status, platform support, independent review, and an explicit migration plan. Do not invent a Ɣơ-native cryptographic primitive or custom protocol.

## 11. Build and verification gates

Before runtime implementation can be promoted:

1. Reconcile the registry programming specification with the existing compiler bootstrap and its actual grammar.
2. Identify supported source profiles and backend/toolchain versions.
3. Record source revision, dependency identities, build configuration, and toolchain inputs.
4. Require independent build verification and compare generated artifacts by documented criteria.
5. Run the full existing registry suite and new runtime contract tests.
6. Confirm canonical encoding fixtures and historical decoder inputs are unchanged.
7. Inspect generated artifacts and test in an isolated environment.
8. Record all failures, unresolved risks, and rollback identifiers.

A green documentation-only workflow is not evidence of runtime behavior. A successful compiler build is not evidence that the capability or security controls are enforced.

## 12. Implementation sequence and stop conditions

The proposed sequence is deliberately incremental:

1. **Specification reconciliation:** map the existing bootstrap, compiler, and backend behavior to Ɣơ-LANG.
2. **Pure schedule model:** implement and test phase resolution without job execution or I/O.
3. **Clock/checkpoint contract:** test clock rollback, restart, duplicate windows, and invalid checkpoints.
4. **Typed effects/capabilities:** specify and enforce a minimal deny-by-default effect model across all backends.
5. **Fault domains and provenance:** add isolation and evidence before enabling privileged operations.
6. **Recovery and resource homeostasis:** add only after checkpoint and fault-injection evidence exists.
7. **Cryptographic provider interface:** add standards-based provider agility and migration tests.
8. **Controlled integration:** require explicit authorization, independent review, and deployment-specific gates.

Stop on missing provenance, failing integrity checks, unexplained fixture changes, unsupported backend differences, unclear authorization, or unsafe execution conditions. Preserve the last verified revision and provide a rollback path.

## 13. Current implementation status

| Capability | Status from inspected evidence |
|---|---|
| Ɣơ/1 11-bit primitive | Existing implementation and tests documented elsewhere; text codebook unresolved |
| Compiler bootstrap | Existing limited implementation; full registry reconciliation pending |
| 12-hour phase scheduler | Proposed only |
| Typed capability/effect enforcement | Not established by current bootstrap |
| Fault containment | Design requirement only |
| Provenance envelope | Design requirement only |
| Adaptive defensive testing | Design requirement only |
| Recovery/checkpointing | Design requirement only |
| Resource homeostasis | Design requirement only |
| Post-quantum cryptographic agility | Design requirement only |

This document is a staged design artifact. It does not claim that any listed runtime capability is implemented, tested, deployed, or active.
