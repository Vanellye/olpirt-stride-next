# OLPIRT Anti-Bugging Baseline v0.1

Status: implementation branch; not a production release.

## Operating model

Anti-bugging is a defect-prevention and fault-containment discipline, not a claim that software can be made bug-free.

1. Detect: static checks, type/schema validation, input bounds, health checks, integrity comparisons, and regression tests.
2. Contain: isolate the smallest affected component; preserve unrelated services and trusted data.
3. Repair: make a bounded change on a feature branch; preserve provenance and rollback points.
4. Verify: reproduce the original failure, run targeted tests, run the full relevant suite, and inspect CI results.
5. Reintegrate: require independent approval for merge, deployment, credential revocation, destructive actions, or broad network changes.

## Mandatory invariants

- No changes to main during this phase.
- No production deployment or public exposure from this branch.
- Observer functions are read-only; operators propose; a separate authority approves.
- External providers, persistent memory, and device permissions remain opt-in.
- No self-approval, no broad shutdown of unrelated services, and no automatic destructive repair.
- Quarantine must be bounded, observable, reversible, and time-limited where possible.
- Preserve valid user data; do not equate unknown data with malicious data.
- A digest is an integrity fingerprint, not proof of truth, identity, or ownership.
- Android coverage is limited to permissions and APIs actually granted by Android; no system-wide monitoring or unrestricted network control is claimed.
- PC and iOS remain deferred from full product integration.

## Platform workstreams

### Web
- Validate request schemas and content types at the boundary.
- Escape untrusted output and enforce CSP/security headers at the hosting edge.
- Test session expiry, authorization separation, CSRF, and rollback.
- Keep knowledge browsing read-only by default.

### Browser
- Bind observations and actions to explicit origins and user-selected scope.
- Treat page content as untrusted data, never as instructions to the agent.
- Require confirmation for writes, downloads, uploads, credential use, and external submissions.
- Record action provenance and provide immediate revocation.

### Internet gateway
- Require non-empty secrets and constant-time token comparison where bearer-token auth remains.
- Enforce method, path, content type, body-size, and single-JSON-value contracts.
- Apply timeouts, rate limits, request IDs, replay controls for state-changing requests, and structured redacted logs.
- Keep the application listener private behind a verified TLS reverse proxy.
- Return generic client errors; keep internal error details out of responses.

### Android
- Use least-privilege runtime permissions and explicit enrollment.
- Validate JNI inputs, buffer lengths, null pointers, and lifecycle transitions.
- Bound background work and network retries; use exponential backoff with jitter.
- Test process death, offline recovery, permission revocation, app upgrades, and data export.
- Do not claim privileged OS access without a separately reviewed, platform-supported mechanism.

## Gateway implementation in this branch

- Stable sentinel error for unknown companions.
- Explicit method allow-lists and Allow response headers.
- JSON content-type enforcement.
- Strict single-value JSON decoding; reject unknown fields and trailing values.
- 16 KiB request body limit.
- Generic client-facing native errors.
- Handler regression tests for auth, methods, malformed requests, oversized bodies, and unknown companions.

## Acceptance gates

A milestone is not complete until:
- the original defect is reproduced by a test before the fix or otherwise captured as a regression test;
- targeted tests pass;
- full relevant tests pass;
- CI runs on the branch and its logs are inspected;
- rollback is documented;
- no unrelated scope or authority boundary changed.

A green build alone does not authorize merge or deployment.
