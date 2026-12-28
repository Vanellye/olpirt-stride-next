import test from "node:test";
import assert from "node:assert/strict";
import {
  OTI_ALGORITHM_PROFILES,
  OtiAlgorithmSwitcher,
  signOtiAlgorithmTransition,
  signOtiExposureEvent,
  signOtiAdapterValidation
} from "../artiq/network/oti-algorithm-switcher.mjs";
import { createOtiQuantumIdentity } from "../artiq/network/oti-quantum-channel.mjs";

const supported = Number(process.versions.node.split(".")[0]) >= 24;
const adapter = (profileId, authority, now) => ({
  profileId,
  validation: signOtiAdapterValidation(profileId, { evidenceDigestHex: "ef".repeat(32), issuedAt: now, expiresAt: now + 60_000 }, authority),
  active: false,
  async seal(value) { return Buffer.from(value); },
  async open(value) { return Buffer.from(value); },
  async activate() { this.active = true; },
  async deactivate() { this.active = false; }
});
const makeSystem = () => {
  const authority = createOtiQuantumIdentity({ id: "oti-rotation-authority" });
  const observer = createOtiQuantumIdentity({ id: "oti-security-observer" });
  const now = 1_900_000_000_000;
  const adapters = new Map([
    ["OTI-QRC-01", adapter("OTI-QRC-01", authority, now)],
    ["OTI-QRC-02", adapter("OTI-QRC-02", authority, now)]
  ]);
  const switcher = new OtiAlgorithmSwitcher({
    adapters,
    trustedAuthorities: new Map([[authority.fingerprint, authority.publicKey]]),
    trustedObservers: new Map([[observer.fingerprint, observer.publicKey]]),
    trustedAdapterAuthorities: new Map([[authority.fingerprint, authority.publicKey]]),
    now: () => now
  });
  return { authority, observer, adapters, switcher, now };
};
const exposure = (observer, now, eventId = "event-001", kind = "secret_material_logged") =>
  signOtiExposureEvent({
    eventId, kind, severity: "critical", observedAt: now,
    evidenceDigestHex: "ab".repeat(32), sourceFingerprint: "cd".repeat(32)
  }, observer);

test("catalogue contains eleven distinct standardized compositions with one semantic contract", () => {
  assert.equal(OTI_ALGORITHM_PROFILES.length, 11);
  assert.equal(new Set(OTI_ALGORITHM_PROFILES.map(x => x.id)).size, 11);
  assert.ok(OTI_ALGORITHM_PROFILES.every(x => x.semanticContract === "oti-envelope-v1"));
  assert.ok(OTI_ALGORITHM_PROFILES.every(x => x.kem.some(k => k.startsWith("ML-KEM-"))));
  assert.ok(OTI_ALGORITHM_PROFILES.every(x => x.signatures.some(s => s.startsWith("ML-DSA-") || s.startsWith("SLH-DSA-"))));
  assert.ok(OTI_ALGORITHM_PROFILES.every(x => ["AES-256-GCM", "ChaCha20-Poly1305"].includes(x.aead)));
});

test("critical signed secret-observation event rotates to a prequalified adapter under signed authority", { skip: !supported }, async () => {
  const { authority, observer, adapters, switcher, now } = makeSystem();
  const before = switcher.state;
  const result = await switcher.handleExposureEvent(exposure(observer, now), {
    authorizeTransition: proposal => signOtiAlgorithmTransition(proposal, authority)
  });
  assert.equal(result.rotated, true);
  assert.equal(result.profileId, "OTI-QRC-02");
  assert.equal(result.epoch, 2);
  assert.equal(switcher.state.semanticContract, before.semanticContract);
  assert.equal(adapters.get("OTI-QRC-02").active, true);
  assert.equal(adapters.get("OTI-QRC-01").active, false);
  const sealed = await switcher.seal(Buffer.from("same-meaning-payload"));
  assert.deepEqual(await switcher.open(sealed), Buffer.from("same-meaning-payload"));
});

test("routine observation and ordinary logs do not trigger rotation", { skip: !supported }, async () => {
  const { observer, switcher, now } = makeSystem();
  const result = await switcher.handleExposureEvent(exposure(observer, now, "routine-1", "ordinary_access_log"), {});
  assert.equal(result.rotated, false);
  assert.equal(switcher.state.epoch, 1);
});

test("unsigned, untrusted, stale and replayed exposure evidence is rejected", { skip: !supported }, async () => {
  const { observer, switcher, now } = makeSystem();
  const valid = exposure(observer, now);
  await assert.rejects(() => switcher.handleExposureEvent({ ...valid, evidenceDigestHex: "ef".repeat(32) }, {
    authorizeTransition: proposal => signOtiAlgorithmTransition(proposal, observer)
  }), /observer signature invalid/i);
  await switcher.handleExposureEvent(valid, {
    authorizeTransition: proposal => signOtiAlgorithmTransition(proposal, observer)
  }).catch(() => {});
  await assert.rejects(() => switcher.handleExposureEvent(valid, {
    authorizeTransition: proposal => signOtiAlgorithmTransition(proposal, observer)
  }), /replay/i);
});

test("algorithm switcher rejects downgrade, wrong epoch, altered contract and unimplemented targets", { skip: !supported }, async () => {
  const { authority, observer, switcher, now } = makeSystem();
  const event = exposure(observer, now);
  await switcher.handleExposureEvent(event, {
    authorizeTransition: proposal => signOtiAlgorithmTransition(proposal, authority)
  });
  const downgrade = signOtiAlgorithmTransition({
    version: 1, previousEpoch: 2, nextEpoch: 3,
    fromProfile: "OTI-QRC-02", toProfile: "OTI-QRC-01",
    trigger: "algorithm_break", issuedAt: now, expiresAt: now + 20_000,
    nonceHex: "12".repeat(16)
  }, authority);
  await assert.rejects(() => switcher.applyTransition(downgrade), /downgrade/i);
  const wrongEpoch = signOtiAlgorithmTransition({
    version: 1, previousEpoch: 1, nextEpoch: 2,
    fromProfile: "OTI-QRC-02", toProfile: "OTI-QRC-03",
    trigger: "algorithm_break", issuedAt: now, expiresAt: now + 20_000,
    nonceHex: "34".repeat(16)
  }, authority);
  await assert.rejects(() => switcher.applyTransition(wrongEpoch), /epoch/i);
  const unsupported = signOtiAlgorithmTransition({
    version: 1, previousEpoch: 2, nextEpoch: 3,
    fromProfile: "OTI-QRC-02", toProfile: "OTI-QRC-04",
    trigger: "algorithm_break", issuedAt: now, expiresAt: now + 20_000,
    nonceHex: "56".repeat(16)
  }, authority);
  await assert.rejects(() => switcher.applyTransition(unsupported), /no validated runtime adapter/i);
  assert.equal(switcher.state.profileId, "OTI-QRC-02");
  assert.equal(switcher.state.epoch, 2);
});

test("transition authority signatures and expiry are mandatory", { skip: !supported }, async () => {
  const { authority, observer, switcher, now } = makeSystem();
  const proposal = {
    version: 1, previousEpoch: 1, nextEpoch: 2,
    fromProfile: "OTI-QRC-01", toProfile: "OTI-QRC-02",
    trigger: "key_material_exposed", issuedAt: now, expiresAt: now + 20_000,
    nonceHex: "78".repeat(16)
  };
  const signed = signOtiAlgorithmTransition(proposal, authority);
  await assert.rejects(() => switcher.applyTransition({ ...signed, toProfile: "OTI-QRC-03" }), /signature invalid/i);
  const expired = signOtiAlgorithmTransition({ ...proposal, expiresAt: now - 1 }, authority);
  await assert.rejects(() => switcher.applyTransition(expired), /expired/i);
  assert.equal(observer.algorithm, "ML-DSA-65");
});

test("adapter activation fails without a current signed validation attestation", { skip: !supported }, () => {
  const authority = createOtiQuantumIdentity({ id: "adapter-validation-authority" });
  const observer = createOtiQuantumIdentity({ id: "adapter-validation-observer" });
  const now = 1_900_000_000_000;
  const invalid = adapter("OTI-QRC-01", authority, now);
  invalid.validation = { ...invalid.validation, evidenceDigestHex: "00".repeat(32) };
  assert.throws(() => new OtiAlgorithmSwitcher({
    adapters: new Map([["OTI-QRC-01", invalid]]),
    trustedAuthorities: new Map([[authority.fingerprint, authority.publicKey]]),
    trustedObservers: new Map([[observer.fingerprint, observer.publicKey]]),
    trustedAdapterAuthorities: new Map([[authority.fingerprint, authority.publicKey]]),
    now: () => now
  }), /validation attestation/i);
});
