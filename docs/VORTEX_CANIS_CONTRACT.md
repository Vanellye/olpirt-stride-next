# Vortex ↔ CANIS integration contract v0.1

## Boundary
Vortex is the policy and evidence-intake plane. CANIS is an independently governed companion and action gateway. Neither component may treat the other's approval as blanket authority.

## Required request envelope
Every proposed action request includes:
- request_id: unique opaque identifier.
- actor_id: registered researcher or service identity.
- authorization_reference: explicit owner-approved authorization record.
- target_scope: exact assets and permitted boundaries.
- allowed_methods: enumerated permitted defensive methods.
- expires_at: authorization expiry.
- policy_version: policy version used for the decision.
- consent_reference: independently checked CANIS consent record.
- evidence_refs: hashes and provenance references, not raw secrets.

## Decision protocol
1. Reject malformed, expired, unverifiable, or out-of-scope requests.
2. Check CANIS consent independently for the exact actor, companion, operation, and data class.
3. Apply Vortex deny rules; a deny is final for that request.
4. Require human approval for external testing, release, publication, and irreversible actions.
5. Return a decision with reason, policy version, timestamp, and audit-event reference.
6. Fail closed when policy or consent services are unavailable.

## Prohibited behavior
No unauthorized access, credential harvesting, persistence, evasion, destructive operations, malware deployment, coercion, or third-party testing without explicit scope. No action may expand its own permissions. Do not expose the existing Termux loopback endpoint on port 8876 publicly.

## Transport and deployment
Use authenticated transport, explicit endpoint allowlists, request size limits, replay protection, and redacted logs. Local development may use loopback only. Never commit bearer tokens, private keys, personal records, or raw secrets. This contract is documentation only; it does not claim a running adapter or production deployment.

## Verification gates
- schema validation for request and decision envelopes;
- consent-denied and consent-unknown tests;
- expired/out-of-scope authorization tests;
- policy-service unavailable test (must fail closed);
- audit continuity and duplicate request tests;
- local-only network binding test;
- human approval gate test.
