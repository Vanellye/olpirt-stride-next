import test from "node:test";
import assert from "node:assert/strict";
import { stageOtiReplacement } from "../artiq/network/oti-ablation-stage.mjs";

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
const verification = ["independent-a", "independent-b"].map(issuer => ({
  issuer, method: "signed-ci-attestation", result: "passed",
  timestamp: "2026-12-28T00:00:00.000Z", evidenceDigest: digest
}));

test("stages a candidate only when all evidence gates pass", () => {
  const result = stageOtiReplacement({ graph, targetIds: ["old"], replacementIds: ["new"], contract, verification });
  assert.equal(result.stage, "verified-candidate");
  assert.equal(result.mutationPerformed, false);
  assert.equal(result.activationPermitted, false);
  assert.ok(Object.values(result.gates).every(Boolean));
});

test("keeps incomplete evidence staged and records blockers", () => {
  const result = stageOtiReplacement({ graph, targetIds: ["old"], replacementIds: ["new"], contract, verification: verification.slice(0, 1) });
  assert.equal(result.stage, "evidence-incomplete");
  assert.equal(result.gates.independentVerifications, false);
  assert.ok(result.blockers.length);
});

test("rejects unknown nodes and target/replacement overlap", () => {
  assert.throws(() => stageOtiReplacement({ graph, targetIds: ["missing"], replacementIds: ["new"], contract, verification }), /Unknown graph node/);
  assert.throws(() => stageOtiReplacement({ graph, targetIds: ["old"], replacementIds: ["old"], contract, verification }), /both target and replacement/);
});

test("blocks staging when unresolved dependency evidence touches target", () => {
  const uncertain = { ...graph, unresolved: [{ from: "old", kind: "dynamic-load" }] };
  const result = stageOtiReplacement({ graph: uncertain, targetIds: ["old"], replacementIds: ["new"], contract, verification });
  assert.equal(result.gates.noUnresolvedTargetDependencies, false);
  assert.equal(result.stage, "evidence-incomplete");
});

test("blocks staging when a resolved consumer would be stranded", () => {
  const connected = { ...graph, edges: [{ from: "consumer", to: "old", kind: "static-relative-import" }] };
  const result = stageOtiReplacement({ graph: connected, targetIds: ["old"], replacementIds: ["new"], contract, verification });
  assert.equal(result.gates.noStrandedConsumers, false);
  assert.equal(result.stage, "evidence-incomplete");
});
