import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { createEnvelope, ReplayGuard, verifyEnvelope } from "../artiq/network/oti-envelope.mjs";

test("OTI envelope verifies trusted Ed25519 identity, binary payload integrity and expiry", () => {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const payload = Buffer.from([0, 1, 2, 127, 128, 255]);
  const envelope = createEnvelope({ payload, senderId: "stl-node-01", privateKey, now: 1000, ttlMs: 5000 });
  assert.equal(typeof envelope.payloadHex, "string");
  assert.equal(typeof envelope.signatureHex, "string");
  assert.equal("payload" in envelope, false);
  assert.equal("signature" in envelope, false);
  assert.equal(/[^0-9a-f]/i.test(envelope.payloadHex + envelope.signatureHex), false);
  const trust = new Map([[envelope.keyId, publicKey]]);
  const verified = verifyEnvelope(envelope, { trustedKeys: trust, now: 1500 });
  assert.equal(verified.ok, true);
  assert.deepEqual(verified.payload, payload);
  assert.equal(verifyEnvelope(envelope, { trustedKeys: trust, now: 7000 }).reason, "expired-or-invalid-time");
});

test("OTI envelope rejects payload tampering, malformed hex and unknown identities", () => {
  const pair = generateKeyPairSync("ed25519");
  const envelope = createEnvelope({ payload: "original", senderId: "node-a", privateKey: pair.privateKey, now: 10 });
  const trust = new Map([[envelope.keyId, pair.publicKey]]);
  const tampered = { ...envelope, payloadHex: Buffer.from("changed").toString("hex") };
  assert.equal(verifyEnvelope(tampered, { trustedKeys: trust, now: 20 }).reason, "payload-digest-mismatch");
  assert.equal(verifyEnvelope({ ...envelope, payloadHex: "0xz1" }, { trustedKeys: trust, now: 20 }).reason, "malformed-envelope");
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
