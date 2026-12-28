import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { stageOtiReplacement, otiVerificationPayload } from "../artiq/network/oti-ablation-stage.mjs";

const digest = "a".repeat(64);
const graph = {
  schema: "oti-ablation-graph/v2",
  nodes: [
    { id: "old", path: "old.mjs", sha256: "b".repeat(64) },
    { id: "new", path: "new.mjs", sha256: "c".repeat(64) },
    { id: "consumer", path: "consumer.mjs", sha256: "d".repeat(64) }
  ],
  edges: [],
  unresolved: []
};
const contract = { name: "oti-envelope-v1", tests: [{ id: "roundtrip", status: "passed", evidenceDigest: digest }] };
const issuers = ["independent-a", "independent-b"].map(issuer => {
  const pair = generateKeyPairSync("ed25519");
  return { issuer, pair, trust: { publicKey: pair.publicKey.export({ type: "spki", format: "pem" }), authorized: true, scopes: ["oti-ablation:verify"] } };
});
const trustedIssuers = Object.fromEntries(issuers.map(item => [item.issuer, item.trust]));
function signedVerification(sourceGraph = graph) {
  const payload = otiVerificationPayload({ graph: sourceGraph, targetIds: ["old"], replacementIds: ["new"], contract });
  return issuers.map(({ issuer, pair }) => ({
    issuer, algorithm: "Ed25519",
    signature: sign(null, Buffer.from(payload), pair.privateKey).toString("base64")
  }));
}

test("stages a candidate only with trusted independent Ed25519 signatures", () => {
  const result = stageOtiReplacement({ graph, targetIds: ["old"], replacementIds: ["new"], contract, verification: signedVerification(), trustedIssuers });
  assert.equal(result.stage, "verified-candidate");
  assert.equal(result.mutationPerformed, false);
  assert.equal(result.activationPermitted, false);
  assert.ok(Object.values(result.gates).every(Boolean));
});

test("issuer names and unsigned metadata do not count as verification", () => {
  const unsigned = issuers.map(({ issuer }) => ({ issuer, method: "signed-ci-attestation", result: "passed", timestamp: "2026-12-28T00:00:00.000Z", evidenceDigest: digest }));
  const result = stageOtiReplacement({ graph, targetIds: ["old"], replacementIds: ["new"], contract, verification: unsigned, trustedIssuers });
  assert.equal(result.stage, "evidence-incomplete");
  assert.equal(result.gates.independentCryptographicVerifications, false);
});

test("rejects untrusted or unauthorized signing identities", () => {
  const denied = { ...trustedIssuers, "independent-b": { ...trustedIssuers["independent-b"], authorized: false } };
  const result = stageOtiReplacement({ graph, targetIds: ["old"], replacementIds: ["new"], contract, verification: signedVerification(), trustedIssuers: denied });
  assert.equal(result.gates.independentCryptographicVerifications, false);
});

test("rejects signatures when proposal evidence changes", () => {
  const signatures = signedVerification();
  const changed = { ...graph, nodes: graph.nodes.map(node => node.id === "old" ? { ...node, sha256: "e".repeat(64) } : node) };
  const result = stageOtiReplacement({ graph: changed, targetIds: ["old"], replacementIds: ["new"], contract, verification: signatures, trustedIssuers });
  assert.equal(result.gates.independentCryptographicVerifications, false);
});

test("keeps incomplete contract evidence staged", () => {
  const incomplete = { name: "oti-envelope-v1", tests: [{ id: "roundtrip", status: "passed" }] };
  const result = stageOtiReplacement({ graph, targetIds: ["old"], replacementIds: ["new"], contract: incomplete, verification: signedVerification(), trustedIssuers });
  assert.equal(result.stage, "evidence-incomplete");
  assert.equal(result.gates.contractTestsPassedWithDigests, false);
});

test("rejects unknown nodes and target/replacement overlap", () => {
  assert.throws(() => stageOtiReplacement({ graph, targetIds: ["missing"], replacementIds: ["new"], contract, verification: signedVerification(), trustedIssuers }), /Unknown graph node/);
  assert.throws(() => stageOtiReplacement({ graph, targetIds: ["old"], replacementIds: ["old"], contract, verification: signedVerification(), trustedIssuers }), /both target and replacement/);
});

test("blocks staging when unresolved dependency evidence touches target", () => {
  const uncertain = { ...graph, unresolved: [{ from: "old", kind: "dynamic-load" }] };
  const result = stageOtiReplacement({ graph: uncertain, targetIds: ["old"], replacementIds: ["new"], contract, verification: signedVerification(uncertain), trustedIssuers });
  assert.equal(result.gates.noUnresolvedTargetDependencies, false);
  assert.equal(result.stage, "evidence-incomplete");
});

test("blocks staging when a resolved consumer would be stranded", () => {
  const connected = { ...graph, edges: [{ from: "consumer", to: "old", kind: "static-relative-import" }] };
  const result = stageOtiReplacement({ graph: connected, targetIds: ["old"], replacementIds: ["new"], contract, verification: signedVerification(connected), trustedIssuers });
  assert.equal(result.gates.noStrandedConsumers, false);
  assert.equal(result.stage, "evidence-incomplete");
});
