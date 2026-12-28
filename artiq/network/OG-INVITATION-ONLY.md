# 7'OG Invitation-Only Network Boundary

The network is private by default. A reachable endpoint is not an enrolled member.

## Mandatory admission requirements

1. Mutual TLS 1.3 validates successfully and the peer certificate matches an operator-provisioned pin.
2. A signed invitation from an operator-managed trusted issuer binds exactly one network ID, peer ID, certificate SHA-256 fingerprint, role, validity interval and unique nonce.
3. An explicit operator approval callback returns true for this admission. Missing, unavailable or negative approval denies admission.
4. The nonce is atomically consumed by durable shared storage. If storage is unavailable, admission fails closed.
5. Only after all checks succeed may the classic OTI envelope listener accept application frames or the quantum peer listener begin its ML-KEM/X25519 and ML-DSA handshake.
6. Revocation and issuer-key rotation are operator-controlled.

Both peer servers require an invitation-gate configuration at startup. The quantum client and classic client require an invitation before connecting. No anonymous enrollment, public discovery, self-service role escalation, open relay, or trust-on-first-use is supported.

## Production requirements not satisfied by this module alone

The production store must implement atomic, durable, cross-process nonce consumption and revocation checks. Operator approval must be backed by a real authenticated control surface, not a hard-coded callback that always returns true. The quantum listener's handshake replay cache is currently process-local and must be replaced by durable shared replay state before multi-instance production.

## Device and carrier boundary

The software does not grant Android runtime permissions, change APN or carrier provisioning, enable radios, create cellular subscriptions, or install OS routes. Those require Android platform APIs and explicit device-owner/operator action. Termux preflight and local control-plane health do not prove cellular upstream connectivity.

## Recovery

If trust registry, certificate validation, operator approval, clock, revocation state, or nonce store is unavailable, reject new admissions. Preserve original signed evidence and existing sessions according to operator policy. Rotate compromised issuer keys and revoke affected invitations. Never disable the gate to restore availability.
