import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { createEnvelope, ReplayGuard, verifyEnvelope } from "../artiq/network/oti-envelope.mjs";

test("OTI envelope verifies trusted Ed25519 identity, payload integrity and expiry", () => {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const envelope = createEnvelope({ payload: "transient hello", senderId: "stl-node-01", privateKey, now: 1000, ttlMs: 5000 });
  const trust = new Map([[envelope.keyId, publicKey]]);
  const verified = verifyEnvelope(envelope, { trustedKeys: trust, now: 1500 });
  assert.equal(verified.ok, true);
  assert.equal(verified.senderId, "stl-node-01");
  assert.equal(verified.payload.toString(), "transient hello");
  assert.equal(verifyEnvelope(envelope, { trustedKeys: trust, now: 7000 }).reason, "expired-or-invalid-time");
});

test("OTI envelope rejects payload tampering and unknown identities", () => {
  const pair = generateKeyPairSync("ed25519");
  const envelope = createEnvelope({ payload: "original", senderId: "node-a", privateKey: pair.privateKey, now: 10 });
  const trust = new Map([[envelope.keyId, pair.publicKey]]);
  const tampered = { ...envelope, payload: Buffer.from("changed").toString("base64") };
  assert.equal(verifyEnvelope(tampered, { trustedKeys: trust, now: 20 }).reason, "payload-digest-mismatch");
  assert.equal(verifyEnvelope(envelope, { trustedKeys: new Map(), now: 20 }).reason, "untrusted-sender-key");
});

test("OTI replay guard accepts a signed message once and rejects duplicates", () => {
  const pair = generateKeyPairSync("ed25519");
  const envelope = createEnvelope({ payload: "once", senderId: "node-b", privateKey: pair.privateKey, now: 100, ttlMs: 1000 });
  const replayGuard = new ReplayGuard();
  const options = { trustedKeys: new Map([[envelope.keyId, pair.publicKey]]), now: 200, replayGuard };
  assert.equal(verifyEnvelope(envelope, options).ok, true);
  assert.equal(verifyEnvelope(envelope, options).reason, "replay-or-replay-capacity");
});
