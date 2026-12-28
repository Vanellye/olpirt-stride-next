import { verify as verifySignature } from "node:crypto";

const fail = reason => Object.freeze({ allowed: false, reason });
const normalizeFingerprint = value => String(value || "").replaceAll(":", "").toLowerCase();

function claimsBytes(claims) {
  return Buffer.from(JSON.stringify([
    claims.version, claims.issuer, claims.networkId, claims.peerId,
    normalizeFingerprint(claims.certificateFingerprint), claims.role,
    claims.notBefore, claims.expiresAt, claims.nonce
  ]), "utf8");
}

/**
 * Verify an issuer-signed, single-use network invitation.
 * The store.consume operation MUST atomically claim a nonce across all
 * processes/instances; a process-local Set is not sufficient for production.
 */
export async function authorizeInvitedPeer({
  invitation, trustedIssuers, store, networkId, peerId,
  peerCertificateFingerprint, tlsAuthorized, requestApproval, now = Date.now()
} = {}) {
  if (tlsAuthorized !== true) return fail("mutual_tls_not_authorized");
  if (!invitation || typeof invitation !== "object" || !invitation.claims || typeof invitation.signature !== "string") {
    return fail("invitation_malformed");
  }
  if (!(trustedIssuers instanceof Map) || !(store && typeof store.consume === "function")) {
    return fail("trust_registry_or_atomic_nonce_store_missing");
  }

  const c = invitation.claims;
  const fields = ["version", "issuer", "networkId", "peerId", "certificateFingerprint", "role", "notBefore", "expiresAt", "nonce"];
  if (fields.some(field => c[field] === undefined || c[field] === null)) return fail("invitation_claim_missing");
  if (c.version !== "og.invite.v1") return fail("invitation_version_unsupported");
  if (typeof c.issuer !== "string" || typeof c.networkId !== "string" || typeof c.peerId !== "string" ||
      typeof c.role !== "string" || typeof c.nonce !== "string" || !c.nonce.trim()) return fail("invitation_claim_invalid");
  if (!Number.isSafeInteger(c.notBefore) || !Number.isSafeInteger(c.expiresAt) || c.expiresAt <= c.notBefore) {
    return fail("invitation_time_invalid");
  }
  if (c.notBefore > now) return fail("invitation_not_yet_valid");
  if (c.expiresAt <= now) return fail("invitation_expired");
  if (c.networkId !== networkId || c.peerId !== peerId) return fail("invitation_subject_mismatch");
  const fingerprint = normalizeFingerprint(c.certificateFingerprint);
  if (!/^[a-f0-9]{64}$/.test(fingerprint)) return fail("invitation_fingerprint_invalid");
  if (typeof peerCertificateFingerprint !== "string") return fail("peer_certificate_missing");
  const actualFingerprint = normalizeFingerprint(peerCertificateFingerprint);
  if (actualFingerprint !== fingerprint) return fail("peer_certificate_mismatch");

  const issuerKey = trustedIssuers.get(c.issuer);
  if (!issuerKey) return fail("invitation_issuer_untrusted");
  let signature;
  try { signature = Buffer.from(invitation.signature, "base64url"); }
  catch { return fail("invitation_signature_malformed"); }
  if (!signature.length || !verifySignature(null, claimsBytes(c), issuerKey, signature)) {
    return fail("invitation_signature_invalid");
  }

  if (typeof requestApproval !== "function") return fail("operator_approval_unavailable");
  let approved = false;
  try { approved = await requestApproval(Object.freeze({ networkId: c.networkId, peerId: c.peerId, role: c.role, issuer: c.issuer, expiresAt: c.expiresAt, certificateFingerprint: fingerprint })); }
  catch { return fail("operator_approval_unavailable"); }
  if (approved !== true) return fail("operator_denied_or_not_approved");

  let consumed;
  try { consumed = await store.consume(c.nonce, c.expiresAt); }
  catch { return fail("invitation_nonce_store_unavailable"); }
  if (consumed !== true) return fail("invitation_already_used_or_revoked");
  return Object.freeze({
    allowed: true,
    networkId: c.networkId,
    peerId: c.peerId,
    role: c.role,
    issuer: c.issuer,
    expiresAt: c.expiresAt,
    certificateFingerprint: fingerprint
  });
}
