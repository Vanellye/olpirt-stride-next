const REQUIRED = Object.freeze(["requestId","nonce","principalId","deviceKeyId","action","resource","destination","policyVersion","issuedAt","expiresAt"]);
const HUMAN_APPROVAL_ACTIONS = new Set(["device.enroll","device.revoke","permission.change","route.change","credential.export","release.publish","deployment.execute"]);

const nonEmpty = value => typeof value === "string" && value.trim().length > 0;
const exact = (a,b) => a === b;
const sameScope = (approval, request) =>
  approval.action === request.action &&
  approval.resource === request.resource &&
  approval.destination === request.destination &&
  approval.principalId === request.principalId &&
  approval.deviceKeyId === request.deviceKeyId;

function decision(state, reason, request) {
  return Object.freeze({
    schema: "pog-decision/v1",
    state,
    reason,
    requestId: request && nonEmpty(request.requestId) ? request.requestId : null,
    policyVersion: request && nonEmpty(request.policyVersion) ? request.policyVersion : null
  });
}

/**
 * Pure, side-effect-free POG policy evaluator.
 *
 * This function does NOT authenticate signatures, attest hardware, persist nonces,
 * write a ledger, or change network/device permissions. Its caller must supply
 * independently verified authentication/attestation/approval facts and a
 * trustworthy nonce-replay result. Missing trust inputs fail closed.
 */
export function evaluatePermissionRequest(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return decision("DENY", "invalid-input", null);
  }
  const { request, policy, principal, device, grant, approval, now, nonceAlreadySeen } = input;
  if (!request || typeof request !== "object" || Array.isArray(request)) {
    return decision("DENY", "missing-request", null);
  }
  const unknown = Object.keys(request).filter(key => !REQUIRED.includes(key));
  if (unknown.length || REQUIRED.some(key => !nonEmpty(request[key]))) {
    return decision("DENY", unknown.length ? "unknown-request-fields" : "missing-request-fields", request);
  }
  if (!policy || !nonEmpty(policy.version) || !Array.isArray(policy.revokedPrincipalIds)) {
    return decision("HOLD", "policy-unavailable-or-malformed", request);
  }
  if (!Number.isFinite(now) || !Number.isFinite(Date.parse(request.issuedAt)) || !Number.isFinite(Date.parse(request.expiresAt))) {
    return decision("DENY", "invalid-time", request);
  }
  const issued = Date.parse(request.issuedAt);
  const expires = Date.parse(request.expiresAt);
  if (issued > now || expires <= now || expires <= issued) return decision("DENY", "request-expired-or-not-yet-valid", request);
  if (request.policyVersion !== policy.version) return decision("HOLD", "policy-version-mismatch", request);
  if (nonceAlreadySeen !== false) return decision("DENY", nonceAlreadySeen === true ? "replayed-nonce" : "nonce-state-unverified", request);

  if (!principal || principal.verified !== true || !nonEmpty(principal.id)) {
    return decision("HOLD", "principal-authentication-unverified", request);
  }
  if (!device || device.verified !== true || !nonEmpty(device.keyId) || device.revoked === true) {
    return decision("HOLD", "device-proof-unverified-or-revoked", request);
  }
  if (principal.id !== request.principalId || device.keyId !== request.deviceKeyId) {
    return decision("DENY", "request-identity-binding-mismatch", request);
  }
  if (policy.revokedPrincipalIds.includes(principal.id)) return decision("DENY", "principal-revoked", request);

  if (!grant || grant.verified !== true || grant.revoked === true) {
    return decision("HOLD", "grant-unverified-or-revoked", request);
  }
  const grantFields = ["principalId","deviceKeyId","action","resource","destination","policyVersion"];
  if (grantFields.some(key => !nonEmpty(grant[key]))) return decision("HOLD", "grant-malformed", request);
  if (grantFields.some(key => !exact(grant[key], request[key]))) return decision("DENY", "grant-scope-mismatch", request);
  if (!Number.isFinite(Date.parse(grant.expiresAt)) || Date.parse(grant.expiresAt) <= now) {
    return decision("DENY", "grant-expired", request);
  }

  if (HUMAN_APPROVAL_ACTIONS.has(request.action)) {
    if (!approval || approval.verified !== true || !nonEmpty(approval.actorId)) {
      return decision("HOLD", "human-approval-required", request);
    }
    if (approval.actorId === principal.id) return decision("DENY", "self-approval-prohibited", request);
    if (!sameScope(approval, request)) return decision("DENY", "approval-scope-mismatch", request);
    if (!Number.isFinite(Date.parse(approval.expiresAt)) || Date.parse(approval.expiresAt) <= now) {
      return decision("DENY", "approval-expired", request);
    }
  }

  return decision("ALLOW", "exact-scope-authorized", request);
}

export const permissionOblationConstants = Object.freeze({
  schema: "pog-decision/v1",
  requestSchema: "pog-request/v1",
  humanApprovalActions: Object.freeze([...HUMAN_APPROVAL_ACTIONS].sort()),
  evaluatorEffects: Object.freeze(["no-network","no-filesystem","no-permission-mutation","no-ledger-write"])
});
