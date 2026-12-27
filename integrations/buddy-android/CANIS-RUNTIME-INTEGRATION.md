# CANIS to Buddy runtime integration contract

Status: adapter specification and host-side bridge implementation. This repository does not contain the upstream Buddy Android source. This file does not claim Buddy has been patched or that a device handshake has completed.

## Verified Buddy integration points

The upstream Buddy implementation exposes these seams:

- Team.tell creates or reuses a member Sessions.Session, then calls ChatHub.sendMember.
- ChatHub.sendTeam fans user messages out to selected team members.
- ChatHub starts the actual agent process through Helper.runFor; the command reaches linux/buddy-run.
- When a member run ends, ChatHub calls Team.reported(this, ses).
- Team.digest carries member reports back into the leader's next turn.

Upstream source: app/src/main/java/app/buddy/assistant/Team.java, ChatHub.java, Helper.java, and linux/buddy-run in https://github.com/ghorbelhamdi/buddy-android.

## Adapter responsibilities

1. Snapshot the active Team and its member sessions.
2. Send CANIS proposal, challenge and verification prompts through Team.tell so Buddy still owns session creation, model selection, Helper.runFor, stop handling and approvals.
3. Observe the member completion path adjacent to Team.reported.
4. Feed structured, provenance-labelled reports into the CANIS C++ coordinator.
5. Send final synthesis to the existing leader chat; the leader remains responsible for the user-facing answer.

## Required host-side hook mapping

| Buddy source seam | CANIS hook |
|---|---|
| ChatHub.sendTeam after recipient validation | TeamCoordinator.begin for independent proposals |
| Team.tell / ChatHub.sendMember | TeamPort.tell_member |
| member completion next to Team.reported | TeamCoordinator.record_report |
| after member reports arrive | challenge_peers, then request_verification |
| leader carry-on path (ChatHub.carryOn) | synthesize_for_leader |

Do not call member completion twice for one run. Use (conversation_id, member_id, run_id) as the idempotency key at the Android boundary.

## Shared memory contract

- Store only after explicit, persisted user consent for the relevant scope.
- Use per-scope Android Keystore keys and an AEAD implementation; no plaintext fallback.
- Use EncryptedMemoryStore with PosixJournalBackend inside Buddy's private app storage, or an equivalent Android JournalBackend.
- The C++ core intentionally receives AeadKeyProvider and ConsentProvider interfaces; production Android code must implement these using Android Keystore and Buddy's existing consent UI/preferences.
- Keep scopes isolated by user/profile and conversation policy. Never expose one chat's private memory to another without an explicit sharing grant.
- Export by scope; delete by scope with journal compaction followed by destruction of that scope's encryption key.
- Never persist passwords, one-time codes, payment data or approval credentials.

## Quantum terminology

CANIS-Q may use correlation identifiers, shared-state synchronization, parallel search and quantum-inspired optimization. This is classical computation. It must not claim quantum entanglement hardware or superluminal communication. A real quantum backend is optional and cannot be required for offline operation.

## Acceptance gates

- Buddy adapter compiles inside the exact upstream source revision.
- Every CANIS dispatch reaches Team.tell and Helper.runFor with normal Buddy safety gates intact.
- Member results are idempotent and attributed to the correct member/run.
- Offline operation works with network disabled.
- Encrypted journal survives process restart and detects tampering through AEAD authentication.
- No consent means no memory write; scope deletion removes records and destroys the corresponding key.
- Existing Buddy team, single-agent, stop, resume, incognito and approval regression tests pass.
