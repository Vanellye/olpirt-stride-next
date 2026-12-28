import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { SecureDelayTolerantChannel } from "../artiq/network/oti-secure-dtn.mjs";

test("secure DTN delivers only signed messages from operator-enrolled identities", () => {
  const pair = generateKeyPairSync("ed25519");
  const trustedKeys = new Map();
  const sender = new SecureDelayTolerantChannel({ trustedKeys, clock: () => 1000 });
  const receiver = new SecureDelayTolerantChannel({ trustedKeys: new Map(), clock: () => 1100 });
  const envelopeReceipt = sender.enqueueSigned({
    payload: "Ɣơ transient payload",
    senderId: "stl-node-a",
    privateKey: pair.privateKey,
    destination: "stl-node-b",
    ttlMs: 5000
  });
  const receiverChannel = new SecureDelayTolerantChannel({
    trustedKeys: new Map([[envelopeReceipt.keyId, pair.publicKey]]),
    queue: sender.queue,
    clock: () => 1100
  });
  const [item] = receiverChannel.leaseVerified();
  assert.equal(item.verification.ok, true);
  assert.equal(item.verification.payload.toString(), "Ɣơ transient payload");
  assert.equal(item.acknowledge(), true);
  assert.equal(receiverChannel.stats().count, 0);
  assert.equal(receiver.stats().count, 0);
});

test("secure DTN retains untrusted envelopes and refuses acknowledgement", () => {
  const pair = generateKeyPairSync("ed25519");
  const sender = new SecureDelayTolerantChannel({ trustedKeys: new Map(), clock: () => 1000 });
  const receipt = sender.enqueueSigned({
    payload: "do not trust",
    senderId: "unknown-node",
    privateKey: pair.privateKey,
    destination: "stl-node-b",
    ttlMs: 5000
  });
  const receiver = new SecureDelayTolerantChannel({ trustedKeys: new Map(), queue: sender.queue, clock: () => 1100 });
  const [item] = receiver.leaseVerified();
  assert.equal(item.verification.ok, false);
  assert.equal(item.verification.reason, "untrusted-sender-key");
  assert.equal(item.acknowledge(), false);
  assert.equal(item.retry(), true);
  assert.equal(receiver.stats().count, 1);
  assert.equal(receipt.bytes > 0, true);
});
