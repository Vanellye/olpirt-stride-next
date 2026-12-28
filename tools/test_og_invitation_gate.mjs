import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { authorizeInvitedPeer } from "../artiq/network/og-invitation-gate.mjs";

const issuer = generateKeyPairSync("ed25519");
const fingerprint = "a".repeat(64);
const now = 1_800_000_000_000;

function claims(overrides = {}) {
  return {
    version: "og.invite.v1",
    issuer: "operator-root-01",
    networkId: "7og-private-alpha",
    peerId: "peer-vivo-01",
    certificateFingerprint: fingerprint,
    role: "member",
    notBefore: now - 1000,
    expiresAt: now + 60_000,
    nonce: "nonce-" + Math.random().toString(16).slice(2),
    ...overrides
  };
}
function bytes(c) {
  return Buffer.from(JSON.stringify([
    c.version, c.issuer, c.networkId, c.peerId,
    c.certificateFingerprint.replaceAll(":", "").toLowerCase(),
    c.role, c.notBefore, c.expiresAt, c.nonce
  ]), "utf8");
}
function invitation(c = claims(), key = issuer.privateKey) {
  return { claims: c, signature: sign(null, bytes(c), key).toString("base64url") };
}
function store() {
  const used = new Set();
  return { async consume(nonce, expiresAt) {
    if (expiresAt <= now || used.has(nonce)) return false;
    used.add(nonce);
    return true;
  }};
}
const base = overrides => ({
  invitation: invitation(claims(overrides)),
  trustedIssuers: new Map([["operator-root-01", issuer.publicKey]]),
  store: store(),
  networkId: "7og-private-alpha",
  peerId: "peer-vivo-01",
  peerCertificateFingerprint: fingerprint,
  tlsAuthorized: true,
  requestApproval: async () => true,
  now
});

test("admits only a correctly signed, TLS-bound, unexpired invitation", async () => {
  const result = await authorizeInvitedPeer(base());
  assert.equal(result.allowed, true);
  assert.equal(result.role, "member");
  assert.equal(result.networkId, "7og-private-alpha");
});

test("rejects missing TLS authorization and certificate mismatch", async () => {
  assert.equal((await authorizeInvitedPeer({ ...base(), tlsAuthorized: false })).reason, "mutual_tls_not_authorized");
  assert.equal((await authorizeInvitedPeer({ ...base(), peerCertificateFingerprint: "b".repeat(64) })).reason, "peer_certificate_mismatch");
});

test("rejects unknown issuers, invalid signatures and expired invitations", async () => {
  const unknown = base();
  unknown.trustedIssuers = new Map();
  assert.equal((await authorizeInvitedPeer(unknown)).reason, "invitation_issuer_untrusted");
  const tampered = base();
  tampered.invitation.claims.role = "administrator";
  assert.equal((await authorizeInvitedPeer(tampered)).reason, "invitation_signature_invalid");
  assert.equal((await authorizeInvitedPeer(base({ expiresAt: now - 1 }))).reason, "invitation_expired");
});

test("rejects wrong network and wrong peer", async () => {
  assert.equal((await authorizeInvitedPeer({ ...base(), networkId: "other-network" })).reason, "invitation_subject_mismatch");
  assert.equal((await authorizeInvitedPeer({ ...base(), peerId: "uninvited-peer" })).reason, "invitation_subject_mismatch");
});

test("consumes invitation nonce once and fails closed when durable store is unavailable", async () => {
  const input = base();
  const first = await authorizeInvitedPeer(input);
  assert.equal(first.allowed, true);
  assert.equal((await authorizeInvitedPeer(input)).reason, "invitation_already_used_or_revoked");
  const unavailable = base();
  unavailable.store = { async consume() { throw new Error("offline"); } };
  assert.equal((await authorizeInvitedPeer(unavailable)).reason, "invitation_nonce_store_unavailable");
});

test("requires explicit operator approval and denies when approval is absent or refused", async () => {
  const denied = base();
  denied.requestApproval = async () => false;
  assert.equal((await authorizeInvitedPeer(denied)).reason, "operator_denied_or_not_approved");
  const missing = base();
  delete missing.requestApproval;
  assert.equal((await authorizeInvitedPeer(missing)).reason, "operator_approval_unavailable");
});
