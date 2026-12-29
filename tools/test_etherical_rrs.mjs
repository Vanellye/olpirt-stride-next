import test from "node:test";
import assert from "node:assert/strict";
import { auditEthericalEvidence, ethericalClaimEvidenceRequirements } from "../artiq/network/etherical-rrs.mjs";

const graph = {
  schema: "oti-ablation-graph/v2",
  nodes: [{ id: "n1", path: "src/main.mjs" }],
  edges: [
    { from: "n1", fromPath: "src/main.mjs", kind: "network-url-literal", specifier: "https://example.invalid" },
    { from: "n1", fromPath: "src/main.mjs", kind: "shell-command-invocation", specifier: "node tools/task.mjs" }
  ],
  unresolved: [{ from: "n1", fromPath: "src/main.mjs", kind: "computed-module-load", expression: "pluginPath" }],
  skipped: [{ path: "vendor/large-file", reason: "size_limit" }]
};

test("RRS reports unresolved dependencies, omitted observations and execution indicators without mutation", () => {
  const report = auditEthericalEvidence({ graph, now: "2030-01-01T00:00:00.000Z" });
  assert.equal(report.schema, "etherical-rrs-report/v1");
  assert.equal(report.mode, "read-only-evidence-audit");
  assert.equal(report.summary.unresolvedDependencies, 1);
  assert.equal(report.summary.incompleteObservations, 1);
  assert.equal(report.summary.networkIndicators, 1);
  assert.equal(report.summary.externalExecutionIndicators, 1);
  assert.ok(report.invariants.includes("source-not-mutated"));
  assert.ok(report.findings.every(item => item.status === "open"));
});

test("RRS rejects claims whose class-specific evidence is missing", () => {
  const report = auditEthericalEvidence({
    graph,
    claims: [{ id: "optical-live", text: "Optical link is production ready", class: "optical-hardware", evidence: [] }]
  });
  assert.equal(report.summary.unsupportedClaims, 1);
  assert.match(report.findings.at(-1).realignment, /calibration-record.*physical-link-test.*safety-review/);
});

test("RRS does not call evidence references proof; complete references remain unverified by this layer", () => {
  const required = ethericalClaimEvidenceRequirements()["internet-reachability"];
  const evidence = required.map(kind => ({ kind, ref: "evidence/" + kind }));
  const report = auditEthericalEvidence({
    graph: { schema: "oti-ablation-graph/v1", nodes: [], edges: [], unresolved: [] },
    claims: [{ id: "uplink", text: "External endpoint reachable", class: "internet-reachability", evidence }]
  });
  assert.equal(report.summary.unsupportedClaims, 0);
  assert.ok(report.invariants.includes("evidence-reference-is-not-evidence-validation"));
});

test("RRS rejects malformed graphs and claims", () => {
  assert.throws(() => auditEthericalEvidence({ graph: {} }), /supported OTI ablation graph/);
  assert.throws(() => auditEthericalEvidence({ graph, claims: [{ id: "x", text: "x", class: "unknown" }] }), /supported evidence class/);
  assert.throws(() => auditEthericalEvidence({ graph, maxFindings: 0 }), /maxFindings/);
});
