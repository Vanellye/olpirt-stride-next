# CANIS to Buddy runtime integration contract

Status: upstream source audited; Android Keystore/JNI memory bridge scaffold committed in the CANIS workspace. The upstream Buddy repository has not been modified, and no writable fork has been created by this session.

## Upstream source pin

- Repository: https://github.com/ghorbelhamdi/buddy-android
- Branch: `main`
- Audited commit: `744c05febc473918022669442365357217099217`
- Audited root tree: `e5d636cf8c3e50691c0ba667fa6f082b241fd639`
- `BuildInfo.java`: Buddy `3.1.0`, version code `612`
- License reported by GitHub: Apache-2.0

Relevant audited blob IDs:
- `Team.java`: `48318239a465bf04f2f7659cc4fd50ee34738c94`
- `ChatHub.java`: `10d4c752633cfcef98f2f526c0b06016289fcfa4`
- `Helper.java`: `0c9b18672854fc203d93dc774e3d0ee95cfc0ff0`
- `linux/buddy-run`: `222c8d43b10dcde4b22c521d1a8e04936a133c75`

The supplied full Buddy APK reports version 3.1.0 by filename and contains the embedded Linux runner; the supplied Buddy MCP APK is a separate edition. APK version/name is not proof that either binary was built from the exact source commit above. The full Buddy APK SHA-256 recorded during inspection is `c8e37cbe86f5201735630331dd7e45e9fa5dd4f5b156ca9ce2a959d87e5c0cd1`; Buddy MCP APK SHA-256 is `73168cd5c1ae2c501e510b954d28ead1427c93ca297532ed158f4a33715d229c`.

## Verified runtime seams

All line numbers below refer to the audited source pin above.

| Source seam | Observed behavior | CANIS integration point |
|---|---|---|
| `Team.tell`, `Team.java:458-514` | Creates/reuses a member session, applies team/member settings, and dispatches through `ChatHub.sendMember`. | Dispatch proposals, challenges and verification requests only through this method. |
| `ChatHub.sendMember`, `ChatHub.java:639-654` | Routes a member message through Buddy's existing send path; if already running, adds a note for its next step. | No direct process launch or parallel bypass. |
| `ChatHub.sendTeam`, `ChatHub.java:661-727` | Validates recipients and signed-in member agents before dispatch. | Observe validated team recipients; preserve all-or-none validation. |
| `ChatHub.sendFromUser`, `ChatHub.java:729-735` | Routes a member-directed user message through `Team.tell`, or a team chat through `sendTeam`. | Preserve user-to-member routing and attribution. |
| `Helper.runFor`, `Helper.java:95-154` | Creates a per-chat run token, arms untrusted-content tracking, starts `/root/bin/buddy-run`, and revokes the token when the process ends. | CANIS must not start its own runner or bypass Buddy's token lifecycle. |
| `Team.reported`, `Team.java:520+` | Collects member output/files, attributes the answer and schedules leader continuation. | Record completion exactly once without replacing Buddy's reporting logic. |
| `Team.digest`, `Team.java:334-351` | Delivers unheard member reports and direct user-to-member messages to the leader. | Feed only provenance-labelled, consent-permitted CANIS summaries into leader context. |
| `ChatHub.carryOn`, `ChatHub.java:817+` | Sends the leader's continuation through the existing chat send path. | Deliver CANIS synthesis as leader context; Buddy's leader remains the user-facing authority. |

`Team.reported` is reached from three completion/failure/stop paths in `ChatHub.java` (around lines 1220, 2610 and 2916). Instrument the centralized reporting method or all three call sites with a single well-defined event contract; do not double-report.

## Important run-identity correction

`Sessions.Session.runId` is incremented in `ChatHub.startRun` (around line 3520), but the current session JSON serialization does not persist that field. Therefore `(conversation_id, member_id, runId)` alone is not a durable idempotency key across process restart.

Before enabling durable completion events, add a per-run UUID (for example `run_key`) to the session model and its serialization/deserialization, rotate it on every `startRun`, and use `(parent_session_id, member_id, run_key)` as the event idempotency key. Preserve existing runId for in-process UI/watchdog logic.

## Correct build edition

The upstream `tools/editions.list` defines separate full Buddy (`github`/`fdroid`), Buddy Code (`play`), Buddy MCP (`mcp`) and watch builds. The supplied full Buddy APK contains the Linux runner; Buddy MCP is a separate screen-provider app and does not own the team coordinator or agent runner. Start integration in the full Buddy source edition. Do not patch the MCP-only app as if it owned `ChatHub`, `Team` or `Helper`.

The upstream contributor guide requires starting feature/bug work with an issue and waiting for maintainer approval before opening a pull request. A fork is the correct private development workspace, but it does not replace that upstream contribution process.

## Adapter responsibilities

1. Snapshot the active Team and its member sessions on Buddy's main thread.
2. Send CANIS proposal, challenge and verification prompts through `Team.tell`.
3. Observe member completion at the centralized reporting seam, including stop and failure outcomes.
4. Send structured, provenance-labelled reports to the CANIS C++ coordinator.
5. Deliver final synthesis to the existing leader through Buddy's own continuation path.
6. Keep Buddy in charge of session creation, model selection, runner tokens, stop/resume, approvals and user-facing output.

## Shared memory contract

- Store only after explicit, persisted user consent for the relevant scope.
- Respect Buddy's incognito mode: never write incognito conversation content to durable CANIS memory.
- Use per-scope Android Keystore keys and an AEAD implementation; no plaintext fallback.
- Use `EncryptedMemoryStore` with `PosixJournalBackend` inside Buddy's private app storage, or an equivalent Android `JournalBackend`.
- The C++ core receives `AeadKeyProvider` and `ConsentProvider` interfaces; production Android code must implement them using Android Keystore and a visible, revocable Buddy consent control.
- Keep scopes isolated by user/profile and conversation policy. Never expose one chat's private memory to another without an explicit sharing grant.
- Export by scope; delete by scope with key destruction and journal compaction, with crash-safe recovery semantics.
- Never persist passwords, one-time codes, payment data or approval credentials.

## Quantum terminology

CANIS-Q may use correlation identifiers, shared-state synchronization, parallel search and quantum-inspired optimization. This is classical computation. It must not claim quantum-entanglement hardware or superluminal communication. A real quantum backend is optional and cannot be required for offline operation.

## Acceptance gates

- A writable fork is created from the audited upstream commit and source ancestry is preserved.
- Adapter and JNI bridge compile in the exact Buddy full-app source revision.
- Every CANIS dispatch reaches `Team.tell` and Buddy's `Helper.runFor` path with normal safety gates intact.
- Completion events include persisted per-run UUIDs and are idempotent across process restart.
- Stop, failure, restart, resume and member removal outcomes are represented without duplicate reports.
- Offline operation works with network disabled; sync is optional and cannot block local operation.
- Encrypted journal survives process restart and detects tampering through AEAD authentication.
- Incognito sessions never enter durable memory; no consent means no memory read or write.
- Scope deletion removes records and destroys the corresponding key with crash-safe recovery.
- Existing Buddy team, single-agent, stop, resume, incognito and approval regression tests pass.

## Android Keystore and JNI scaffold added in the CANIS workspace

Files under `integrations/buddy-android/canis-runtime/`:
- `CanisKeystoreAeadProvider.java`: per-scope AES-256-GCM keys in `AndroidKeyStore`; 12-byte IV, 128-bit tag, caller-supplied AAD, strict failure behavior and scoped key deletion.
- `CanisMemoryConsentStore.java`: durable scope consent state in app-private preferences. A real Buddy screen must provide the visible confirmation and call the grant method only after the user confirms.
- `CanisNativeMemory.java`: JNI facade. The journal path is derived from `Context.getFilesDir()`, not a caller-selected external path.
- `jni_memory_bridge.cpp` and `canis/src/jni_memory_bridge.cpp`: JNI callbacks into the Java Keystore and consent providers.
- Android CMake builds a separate `canis_jni` shared library; the Java facade loads `canis_jni`.

These files are a transplantable integration scaffold, not yet integrated into Buddy's upstream source tree. They have not yet been verified on the user's phone. Android Keystore can be hardware-backed on supported devices, but this implementation does not assume or claim StrongBox/TEE backing without querying and recording the device's actual security level.

The GitHub Actions workflow now has an Android arm64 NDK and Java compilation job. Its result is pending at the time this document was updated. A successful CI build will not substitute for device tests of key persistence, AEAD tamper rejection, app restart, consent revocation, or Buddy runtime behavior.

### Device-side test harness

`CanisKeystoreAeadProviderSelfTest.run()` checks:
- a fresh provider instance can decrypt ciphertext made by the earlier provider instance (Keystore key persistence across provider recreation);
- repeated encryption yields distinct GCM nonces;
- wrong AAD and modified ciphertext are rejected;
- a different scope cannot decrypt the record;
- deleting a scope key makes its prior ciphertext unreadable.

This class is compiled by CI but is not an Android instrumentation test runner. It must be invoked on a disposable test scope on a physical device before claiming device verification. App-process death/restart, Android backup/restore, device reboot, and actual Keystore hardware security level still require separate device tests.
