# Genesis 38 live-readiness plan

## Current state

All 38 Genesis 38 registry entries have user-authorized human review recorded. That approval is limited to registry inclusion. It is not a runtime activation or capability grant. The current CANIS Alpha foundation keeps external providers disabled by default and only holds conversation context in process memory.

## Fail-closed capability layers

Each pet receives an independent state. All runtime capabilities begin disabled, including for registry-approved pets.

| Layer | Gate before enablement | Runtime boundary |
|---|---|---|
| Live activation | Separate per-pet activation approval and readiness checks | Register as an interactive companion only; no capability inheritance |
| Autonomous actions | Narrow, reversible action allow-list; explicit owner approval | No feeding, medication, vehicle, door-lock, purchase, or other high-impact action |
| Persistent memory | Explicit opt-in, encryption at rest, retention limit, and view/export/delete controls | Per-pet data isolation; deletion must be verifiable |
| Analytics | Explicit opt-in, data minimization, aggregation, and opt-out | No raw private conversation export by default |
| External device permissions | Named device, exact operation, duration/expiry, and separate approval | Per-action confirmation remains mandatory; no unrestricted device access |

## Required implementation sequence

1. Keep the 38 source identities immutable and preserve existing CANIS companions.
2. Add per-pet capability state with every permission off by default.
3. Run the browser UI end-to-end tests and verify accessibility, isolation, and data export/deletion behavior.
4. Build persistent memory only after encryption, consent, retention, and deletion tests exist.
5. Build analytics only after opt-in, aggregation, minimization, and opt-out tests exist.
6. Integrate a device adapter only after the physical device, protocol, permitted operations, safe state, and owner confirmation flow are specified and tested on a bench.
7. Require separate human approval for each pet/capability grant. Registry review never cascades into capability grants.

## Implementation status

- [x] Registry approval recorded for 38 entries
- [x] Fail-closed capability state and validation policy added
- [x] Tests cover cross-pet grants, missing consent constraints, and prohibited autonomy
- [ ] Per-pet live runtime registration
- [ ] Encrypted persistent-memory backend and user controls
- [ ] Privacy-preserving analytics pipeline
- [ ] Named device adapter and bench test
- [ ] Browser UI end-to-end verification
- [ ] Separate per-pet capability approvals

This is a readiness foundation, not a claim that any live service, memory store, analytics collector, or device connection has been activated.
