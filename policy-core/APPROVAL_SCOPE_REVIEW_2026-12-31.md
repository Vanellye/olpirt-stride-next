# Protected Skin approval-scope review — 2026-12-31

## Purpose

Record the next policy gate before adding Android or 7'OG adapters. This document is a review artifact only; it does not authorize runtime behavior or network activity.

## Verified source observations

The current `IntentPolicyMachine`:
- records a single boolean approval, not the intent being approved;
- increments a generation counter, but does not bind activation to a captured generation;
- has no authorization expiry or deterministic clock;
- allows `beginApproval()` from `REVOKED`, which may be acceptable only if a fresh approval is required and the prior grant is invalidated;
- returns `REQUIRE_EXPLICIT_APPROVAL` for send/path requests even while active, rather than exposing a distinct policy capability to an adapter;
- returns local status access in all states, including `FAILED`, which should remain strictly read-only and non-sensitive.

The existing harness checks basic state transitions but does not check intent binding, stale approval, expiry, replay, null/unknown intent, or adapter behavior after revocation.

## Required next gate

Before any adapter is connected, introduce a deterministic authorization record with:
1. exact intent/scope binding (for example, local diagnostics versus network-path activation versus data export);
2. monotonically increasing generation captured by the approval;
3. explicit expiry evaluated against an injected monotonic test clock;
4. one-time consumption for consequential activation;
5. revocation/failure invalidation of all outstanding records;
6. fail-closed handling of null, stale, expired, mismatched, replayed, or malformed records.

The policy core must still never transmit data or grant OS permissions. Android must independently obtain the system VPN consent, and the 7'OG adapter must independently enforce its own authorization boundary.

## Deterministic test vectors to add

- Approval for diagnostics cannot activate a network path.
- Approval for network path cannot authorize data export.
- Approval from an earlier generation is rejected after revoke/recovery.
- Expired approval is rejected at the exact expiry boundary.
- Reusing a consumed approval is rejected.
- A failed state rejects every consequential action.
- Emergency stop is always available and invalidates outstanding approvals.
- Local status remains available without granting access to protected data.

## Safety boundary

No Android adapter, socket, listener, tunnel, radio, precise-location access, credential, deployment, or live network operation is introduced by this review artifact. All follow-up tests must remain offline and deterministic.
