# CANIS Execution Gates and Completion Path

This register defines the next implementation milestones for the CANIS Buddy integration. It is a plan and acceptance contract; a milestone is not complete until its evidence is attached.

## Operating rules

- Preserve the current foundation and work on the isolated integration branch.
- Keep host, Android build, reproducibility, physical-device, recovery, signing, and release gates distinct.
- Every gate records the commit SHA, toolchain versions, command, result, and artifact digest.
- Fail closed on missing, stale, ambiguous, corrupted, or unverified evidence.
- Do not silently retry agent work, grant consent, widen permissions, merge, sign, or publish.

## Ordered milestones

### M0 — Build evidence capture
**Goal:** make every failed build diagnosable without rerunning expensive steps blindly.

Acceptance:
- Preserve the independently rebuilt APK when reproducibility comparison fails.
- Compare APK ZIP entry names, sizes, CRCs, and SHA-256 hashes.
- Report the first differing entry and classify it as native library, DEX, resource, manifest, signature, or generated metadata.
- Retain both source APK and independent rebuild as CI artifacts with commit and toolchain metadata.
- Never weaken or skip the comparison to turn a red result green.

### M1 — Reproducibility closure
**Goal:** make independent builds byte-identical or explain every permitted signature-only difference.

Acceptance:
- Rebuild F-Droid and Buddy MCP APKs in clean, separate paths.
- Pin NDK, CMake, JDK, Gradle wrapper, dependency inputs, and build tools.
- Eliminate timestamps, absolute paths, unstable archive ordering, and host-specific generated data where found.
- Run two independent clean rebuilds; compare all ZIP entries and whole artifacts.
- Publish a machine-readable reproducibility report with hashes and the exact differing paths, if any.

### M2 — Core CI observability and recovery
**Goal:** make the core workflow reliably schedule and expose actionable job evidence.

Acceptance:
- Confirm workflow file presence on the default branch and target ref.
- Confirm trigger filters match push and pull-request base branches.
- Verify the workflow parses and produces both host and Android jobs.
- Capture workflow run, check-suite, and job identifiers for every attempt.
- Host CMake/CTest and Android arm64 JNI build both pass on the same commit.
- No manual bypass or success claim when GitHub reports zero jobs.

### M3 — Native boundary hardening
**Goal:** remove ambiguous ownership and stale-report hazards at the JNI boundary.

Acceptance:
- RAII for every acquired JNI string, array, and global reference.
- Explicit UTF-8 and payload-length limits before allocation.
- No Java exception crosses the native boundary; failures are surfaced as typed errors.
- Concurrent close/read/write behavior is serialized and tested.
- Fuzz malformed, oversized, truncated, duplicate, and stale report frames.
- Verify no report can be attributed to a run without a matching active dispatch marker.

### M4 — Evidence fabric
**Goal:** make multi-agent results independently verifiable and easier to reconcile.

Event envelope:
- schema version, event ID, run key, team generation, actor ID, event kind, sequence,
  creation time, payload digest, and previous-event digest.
- Evidence payloads remain bounded and are stored separately from the envelope.
- Duplicate event IDs are idempotent; conflicting duplicates fail closed.
- Chain gaps, invalid digests, unknown schema versions, stale generations, and membership
  mismatches are explicit verification failures.
- Synthesis references the exact evidence event IDs it used; it cannot silently add facts.
- Offline verification works without network access; synchronization is an optional transport.

Acceptance:
- Deterministic fixtures for valid chains, duplicate events, gaps, tampering, reordering,
  schema migration, and stale run generations.
- Host tests verify the same canonical event bytes as Android tests.
- A compact evidence export is inspectable without exposing plaintext memory.

### M5 — Consent and durable memory assurance
**Goal:** prove memory is opt-in, scoped, encrypted, and erasable.

Acceptance:
- Consent is default-deny and scoped to a team.
- Incognito is excluded at every write and read boundary.
- AES-GCM nonce uniqueness and AAD binding are tested on-device.
- Revocation blocks writes before key destruction and journal compaction.
- Failed erasure remains visibly pending and retryable; no plaintext fallback.
- Scope separation, corruption, interrupted compaction, and key invalidation are tested.
- Record what Android Keystore reports about hardware backing; do not infer hardware backing.

### M6 — Recovery with explicit consent
**Goal:** resume review context safely without replaying agent work.

Acceptance:
- Separate recovery consent, default-deny.
- Encrypted, versioned snapshots bind to run key, team configuration digest, generation,
  and creation time.
- Atomic write protocol: temporary file, fsync, rename, directory fsync.
- Reject partial tails, unknown schemas, rollback generations, and membership mismatches.
- Restore evidence and phase metadata only; never redispatch tasks automatically.
- Show a user-visible recovered-state review before continuing.
- Test process death and reboot at every transition and revocation boundary.

### M7 — Physical-device acceptance
**Goal:** validate real Android behavior on supported hardware.

Acceptance:
- Complete the D01-D17 device matrix on the Galaxy Z Fold 7.
- Verify offline execution, multi-agent attribution, report framing, and run-key rotation.
- Verify real Keystore AES-GCM, tamper rejection, scope isolation, key destruction, and
  journal reopening.
- Verify process-death fail-closed behavior before recovery is enabled.
- Attach device model, Android build, app version, test logs, and sanitized evidence.

### M8 — Signed release readiness
**Goal:** produce distributable artifacts with an authorized signing identity.

Acceptance:
- Authorized signing configuration is supplied by the owner; never invent or request secrets
  in source control.
- Signed APK/AAB fingerprints are recorded and independently checked.
- Reproducibility and package guards pass on the release commit.
- Verify package IDs, version codes, 16 KB ELF alignment, split installation, and update path.
- Draft PR review is complete; publication remains a separate explicit approval.

## Efficiency improvements

1. **One-command gate runner:** a local script runs host tests, native build, JNI checks,
   artifact hashes, and report generation in the same order as CI.
2. **Evidence manifest:** each run emits JSON containing commit, toolchain, command, exit
   status, artifact SHA-256, and linked test report.
3. **Failure-first CI:** inexpensive syntax, host, and native checks run before full Android
   packaging; expensive rebuilds start only after required inputs are pinned.
4. **Golden fixtures:** canonical event and journal fixtures are shared across host and Android
   tests to prevent divergent serialization behavior.
5. **Risk-based test selection:** map each changed path to its required test gates; never
   omit security, consent, or recovery tests when their code changes.
6. **No hidden green:** skipped, unavailable, unrun, and inconclusive are distinct outcomes.

## Completion definition

CANIS is complete only when M0-M8 have evidence appropriate to each gate. A successful compile
is not device acceptance; an uploaded unsigned artifact is not a signed release; and a durable
memory store is not coordinator recovery.
