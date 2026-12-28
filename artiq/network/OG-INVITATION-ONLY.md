# 7'OG Invitation-Only Network Boundary

The network is private by default. A reachable endpoint is not an enrolled member.

## Admission requirements

1. Mutual TLS must validate successfully.
2. The invitation must be signed by an issuer in the operator-managed trust registry.
3. The invitation binds one network ID, peer ID, certificate SHA-256 fingerprint, role, validity interval and unique nonce.
4. The fingerprint must come from the already-validated TLS peer certificate and match the invitation.
5. The invitation must be within its validity window.
6. The nonce must be atomically consumed by a durable shared store. If the store is unavailable, admission fails closed.
7. Revocation and issuer-key rotation are operator-controlled.

## Important separation

TLS proves the transport peer's certificate chain and possession of its private key. The invitation gate separately proves that the operator admitted that peer to this network. Neither a public HTTPS connection nor knowledge of the endpoint URL grants membership.

No public peer discovery, anonymous enrollment, self-service role escalation, open relay, or automatic trust-on-first-use is provided. Invitations should be delivered out of band. Do not put invitation secrets, private keys, or bearer credentials in logs or screenshots.

## Production storage requirement

The gate accepts a store adapter with an atomic `consume(nonce, expiresAt)` operation. Production must implement this with durable transactional storage shared by all admission instances and integrate revocation checks. An in-memory Set is suitable only for isolated tests, not production.

## Recovery

If the trust registry, certificate validation, clock, revocation state, or nonce store is unavailable, reject new admission and preserve existing established sessions according to operator policy. Rotate compromised issuer keys and revoke affected invitations. Do not disable the gate to restore availability.


## Listener enforcement status

The classic OTI envelope listener supports an optional invitationGate configuration. When configured, it requires an invitation frame before accepting application envelopes and returns an invitation-accepted response only after signature, peer/network binding, certificate fingerprint, expiry and atomic nonce consumption succeed. Configure this gate on every private listener; leaving invitationGate unset retains legacy certificate-pin-only behavior and is not invitation-only.

The quantum-resilient peer listener is not yet wired to this invitation frame. Do not expose that listener as an invitation-only endpoint until equivalent enforcement is integrated and tested there. The gate module and classic listener do not by themselves complete production rollout.
