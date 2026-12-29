import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { verifyAdapterManifest, registerAdapterManifest, loadAdapterRegistry } from "../artiq/network/adapter-registry.mjs";
import { appendReceipt, verifyReceiptLedger } from "../artiq/network/persistent-receipts.mjs";
import { evaluateDream } from "../artiq/network/dream-evaluator.mjs";

const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const trustedIssuers = { operator: { authorized: true, scopes: ["7og-adapter:register"], publicKey: publicKey.export({ type: "spki", format: "pem" }) } };
const manifest = {
  schema: "7og-adapter-manifest/v1", adapterId: "lux.optical", version: "1.0.0",
  capabilities: ["optical.measure", "transport.send"], inputSchemas: ["7og-envelope/v1"], outputSchemas: ["7og-receipt/v1"],
  resourceLimits: { timeoutMs: 5000, maxMemoryMb: 128 }, networkAccess: "none", dataClass: "internal", artifactSha256: "a".repeat(64)
};
const signed = { issuer: "operator", algorithm: "Ed25519", manifest, signature: sign(null, Buffer.from(JSON.stringify(manifest, Object.keys(manifest).sort())), privateKey).toString("base64") };
// Sign the canonical stable JSON representation used by the verifier.
const canonical = value => value === null || typeof value !== "object" ? JSON.stringify(value) : Array.isArray(value) ? "[" + value.map(canonical).join(",") + "]" : "{" + Object.keys(value).sort().map(k => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
signed.signature = sign(null, Buffer.from(canonical(manifest)), privateKey).toString("base64");

test("adapter registration requires authorized Ed25519 signature and remains disabled", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "7og-registry-"));
  try {
    const result = await registerAdapterManifest({ root, envelope: signed, trustedIssuers });
    assert.equal(result.accepted, true);
    assert.equal(result.state, "verified-disabled");
    assert.equal(result.activationPermitted, false);
    assert.equal((await loadAdapterRegistry({ root, trustedIssuers })).length, 1);
    const custody = await verifyReceiptLedger(path.join(root, "receipts"));
    assert.equal(custody.count, 1);
    assert.equal(custody.records[0].type, "adapter-registered-disabled");
    assert.equal((await registerAdapterManifest({ root, envelope: signed, trustedIssuers })).reason, "version-already-registered");
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("registry rejects wildcard capabilities, unsigned manifests and unauthorized issuers", () => {
  assert.equal(verifyAdapterManifest({ ...signed, signature: "" }, trustedIssuers).accepted, false);
  assert.equal(verifyAdapterManifest({ ...signed, issuer: "unknown" }, trustedIssuers).reason, "issuer-not-authorized");
  const bad = { ...signed, manifest: { ...manifest, capabilities: ["*"] } };
  assert.equal(verifyAdapterManifest(bad, trustedIssuers).reason, "invalid-manifest");
});

test("receipt ledger is durable, ordered and hash chained", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "7og-receipts-"));
  try {
    const first = await appendReceipt({ root, type: "adapter-verified", subject: "lux.optical@1.0.0", actor: "operator", evidenceRefs: ["ci/run/1"] });
    const second = await appendReceipt({ root, type: "adapter-quarantined", subject: "unknown.plugin", actor: "system-policy", payloadDigest: "b".repeat(64) });
    assert.equal(second.sequence, 2);
    assert.equal(second.previousHash, first.receiptHash);
    assert.equal((await verifyReceiptLedger(root)).valid, true);
    const file = path.join(root, "000000000001.json");
    const raw = await readFile(file, "utf8");
    await import("node:fs/promises").then(fs => fs.writeFile(file, raw.replace("adapter-verified", "adapter-approved")));
    await assert.rejects(verifyReceiptLedger(root), /integrity failure/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("concurrent receipt writers serialize without sequence collisions", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "7og-receipts-concurrent-"));
  try {
    const records = await Promise.all(Array.from({ length: 8 }, (_, index) => appendReceipt({
      root, type: "concurrent-test", subject: "writer-" + index, actor: "test"
    })));
    assert.equal(records.length, 8);
    const ledger = await verifyReceiptLedger(root);
    assert.equal(ledger.count, 8);
    assert.deepEqual(ledger.records.map(item => item.sequence), [1,2,3,4,5,6,7,8]);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("dream evaluator preserves climbs, plateaus and honest regressions", () => {
  const report = evaluateDream([
    { id: "baseline", gateCoverage: 3, gateTotal: 7, verifiedArtifacts: 2, independentTests: 4, unresolvedCritical: 4, regressions: 1 },
    { id: "improved", gateCoverage: 5, gateTotal: 7, verifiedArtifacts: 5, independentTests: 12, unresolvedCritical: 2, regressions: 0 },
    { id: "plateau", gateCoverage: 5, gateTotal: 7, verifiedArtifacts: 5, independentTests: 12, unresolvedCritical: 2, regressions: 0 },
    { id: "regressed", gateCoverage: 4, gateTotal: 7, verifiedArtifacts: 5, independentTests: 12, unresolvedCritical: 3, regressions: 1 }
  ]);
  assert.equal(report.trend, "net-ascending");
  assert.equal(report.points[1].direction, "ascending");
  assert.equal(report.points[2].direction, "steady");
  assert.equal(report.points[3].direction, "regression-detected");
  assert.equal(report.promotionAdvice, "HOLD_PROMOTION_INVESTIGATE_REGRESSION");
  assert.equal(report.graph.edges.length, 3);
});

test("RRS CLI consumes a real OTI graph and writes a durable audit receipt", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "7og-rrs-cli-"));
  try {
    const source = path.join(root, "source");
    const out = path.join(root, "out", "report.json");
    const receipts = path.join(root, "receipts");
    await import("node:fs/promises").then(fs => fs.mkdir(source));
    await import("node:fs/promises").then(fs => fs.writeFile(path.join(source, "entry.mjs"), 'fetch("https://example.invalid");\\n'));
    const cli = path.resolve("tools/etherical-rrs.mjs");
    const result = spawnSync(process.execPath, [cli, "audit", "--root", source, "--output", out, "--receipts", receipts], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(await readFile(out, "utf8"));
    assert.equal(report.mode, "read-only-evidence-audit");
    assert.equal(report.sourceGraph.edgeCount, 1);
    assert.equal(report.summary.networkIndicators, 1);
    assert.equal((await verifyReceiptLedger(receipts)).count, 1);
  } finally { await rm(root, { recursive: true, force: true }); }
});
