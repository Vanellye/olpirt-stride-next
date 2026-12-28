import test from "node:test";
import assert from "node:assert/strict";
import {
  createOtiQuantumIdentity,
  createOtiQuantumInitiator,
  acceptOtiQuantumOffer
} from "../artiq/network/oti-quantum-channel.mjs";

const supported = Number(process.versions.node.split(".")[0]) >= 24;
test("OTI hybrid quantum-resilient handshake authenticates both ML-DSA identities", { skip: !supported }, async () => {
  const alice = createOtiQuantumIdentity({ id: "stl-node-alice" });
  const bob = createOtiQuantumIdentity({ id: "stl-node-bob" });
  const aliceTrust = new Map([[bob.fingerprint, bob.publicKey]]);
  const bobTrust = new Map([[alice.fingerprint, alice.publicKey]]);
  const initiator = createOtiQuantumInitiator({ identity: alice, trustedResponders: aliceTrust });
  const accepted = await acceptOtiQuantumOffer(initiator.offer, { identity: bob, trustedInitiators: bobTrust });
  const left = await initiator.complete(accepted.response);
  const right = accepted.session;
  const frame = await left.seal(Buffer.from([0, 1, 2, 127, 128, 255]), Buffer.from("control-plane"));
  assert.equal(/[^0-9a-f]/i.test(frame.ciphertextHex + frame.aadHex), false);
  assert.deepEqual(await right.open(frame), Buffer.from([0, 1, 2, 127, 128, 255]));
  await assert.rejects(() => right.open(frame), /Replay/);
  left.close();
  right.close();
});

test("OTI handshake rejects unknown and tampered initiator identities", { skip: !supported }, async () => {
  const alice = createOtiQuantumIdentity({ id: "alice" });
  const bob = createOtiQuantumIdentity({ id: "bob" });
  const initiator = createOtiQuantumInitiator({ identity: alice, trustedResponders: new Map([[bob.fingerprint, bob.publicKey]]) });
  await assert.rejects(() => acceptOtiQuantumOffer(initiator.offer, { identity: bob, trustedInitiators: new Map() }), /not enrolled/);
  const tampered = { ...initiator.offer, initiatorId: "attacker" };
  await assert.rejects(() => acceptOtiQuantumOffer(tampered, { identity: bob, trustedInitiators: new Map([[alice.fingerprint, alice.publicKey]]) }), /signature invalid/);
});

test("OTI channel batches bounded parallel frame encryption and ordered opening", { skip: !supported }, async () => {
  const alice = createOtiQuantumIdentity({ id: "batch-a" });
  const bob = createOtiQuantumIdentity({ id: "batch-b" });
  const initiator = createOtiQuantumInitiator({ identity: alice, trustedResponders: new Map([[bob.fingerprint, bob.publicKey]]) });
  const accepted = await acceptOtiQuantumOffer(initiator.offer, { identity: bob, trustedInitiators: new Map([[alice.fingerprint, alice.publicKey]]) });
  const left = await initiator.complete(accepted.response);
  const right = accepted.session;
  const values = Array.from({ length: 24 }, (_, i) => ({ payload: Buffer.from("frame-" + i), aad: Buffer.from("oti-data") }));
  const frames = await left.sealBatch(values, { concurrency: 6 });
  assert.equal(frames.length, 24);
  assert.equal(new Set(frames.map(x => x.sequence)).size, 24);
  const opened = await right.openBatch([...frames].reverse());
  assert.deepEqual(opened, values.map(x => x.payload));
  left.close();
  right.close();
  await assert.rejects(() => left.seal("after close"), /closed/);
});

test("OTI channel rejects malformed binary wire fields and modified ciphertext", { skip: !supported }, async () => {
  const alice = createOtiQuantumIdentity({ id: "tamper-a" });
  const bob = createOtiQuantumIdentity({ id: "tamper-b" });
  const initiator = createOtiQuantumInitiator({ identity: alice, trustedResponders: new Map([[bob.fingerprint, bob.publicKey]]) });
  const accepted = await acceptOtiQuantumOffer(initiator.offer, { identity: bob, trustedInitiators: new Map([[alice.fingerprint, alice.publicKey]]) });
  const left = await initiator.complete(accepted.response);
  const right = accepted.session;
  const emptyAadFrame = await left.seal("empty-aad");
  assert.deepEqual(await right.open(emptyAadFrame), Buffer.from("empty-aad"));
  const frame = await left.seal("integrity");
  await assert.rejects(() => right.open({ ...frame, ciphertextHex: "zz" }));
  await assert.rejects(() => right.open({ ...frame, ciphertextHex: frame.ciphertextHex.slice(0, -2) + "00" }));
  left.close();
  right.close();
});
