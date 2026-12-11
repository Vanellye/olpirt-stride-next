# CANIS Consent Authority Boundary

## Purpose

The native CANIS engine must not treat a UI boolean, a caller-supplied decision, or a stale cached flag as proof of consent. Provider use and memory persistence require an active grant scoped to both the companion ID and the consent category.

## Ledger categories

- `external_provider`: permission to send conversation content to an external conversation provider.
- `memory`: permission to persist conversation messages for the named companion.

Other categories remain distinct. Do not reinterpret analytics, voice, or device-control consent as provider or memory consent.

## Verification contract

The append-only ledger implementation exposes `canis.consent.has_active_grant(path, companion_id, category)`.

That function:
1. Verifies the complete ledger hash chain before resolving a decision.
2. Rejects unknown companion IDs and categories.
3. Selects the latest event for the exact companion/category pair.
4. Returns true only when the latest verified decision is `granted`.
5. Returns false when no matching event exists or the ledger is absent.
6. Raises `ConsentLedgerError` on malformed records or integrity failures. Callers must fail closed.

## Native host adapter contract

A host implementation of `canis::alpha::ConsentAuthority` must call the verified ledger resolver (or implement the same canonical verification algorithm) for every authorization check. It must not trust a UI flag or accept an unverified event hash as a grant.

- `external_provider` checks must occur before provider invocation.
- `memory` checks must occur before every persistence operation.
- Revocation must take effect on the next check.
- The adapter must bind the ledger path to the user's configured protected storage location.
- Verification failures must deny the operation and be surfaced as errors; never convert them into grants.
- No consent event is created automatically by interaction, provider use, or memory writes.

## Current implementation boundary

The C++ interface and fail-closed engine checks are implemented on `feature/canis-provider-use-telemetry`. The Python ledger now recognizes `external_provider` and exposes latest-decision resolution.

A production C++/Python host adapter, protected-path configuration, and integration test against a real hash-chained ledger are still required. The test authority in native unit tests is a deterministic test double, not proof of production ledger integration.
