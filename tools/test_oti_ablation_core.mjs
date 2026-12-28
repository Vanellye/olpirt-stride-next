import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { discoverOtiAblation, simulateOtiAblation } from "../artiq/network/oti-ablation-core.mjs";

test("discovers static imports and simulates cuts without source mutation", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "oti-graph-"));
  try {
    await mkdir(path.join(root, "lib"));
    const source = path.join(root, "main.mjs");
    const original = 'import "./lib/core.mjs";\n';
    await writeFile(source, original);
    await writeFile(path.join(root, "lib/core.mjs"), "export const core = true;\n");
    await writeFile(path.join(root, "package.json"), JSON.stringify({ dependencies: { example: "^1.0.0" } }));
    const graph = await discoverOtiAblation({ roots: [root] });
    assert.equal(graph.schema, "oti-ablation-graph/v1");
    assert.ok(graph.edges.some(e => e.kind === "static-relative-import" && e.resolution === "resolved"));
    assert.ok(graph.edges.some(e => e.specifier === "example" && e.resolution === "declared-not-runtime-verified"));
    const target = graph.nodes.find(n => n.path === "lib/core.mjs");
    const simulation = simulateOtiAblation(graph, [target.id]);
    assert.equal(simulation.mutationPerformed, false);
    assert.equal(simulation.potentiallyStrandedConsumers.length, 1);
    assert.equal(await readFile(source, "utf8"), original);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("CLI resolves repeated roots and writes a new graph without overwriting", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "oti-cli-root-"));
  const outputDir = await mkdtemp(path.join(os.tmpdir(), "oti-cli-out-"));
  const output = path.join(outputDir, "graph.json");
  try {
    await writeFile(path.join(root, "entry.og"), "seed\n");
    const cli = path.resolve("tools/oti-ablation.mjs");
    const run = spawnSync(process.execPath, [cli, "discover", "--root", root, "--output", output], { encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    const graph = JSON.parse(await readFile(output, "utf8"));
    assert.equal(graph.nodes.length, 1);
    const second = spawnSync(process.execPath, [cli, "discover", "--root", root, "--output", output], { encoding: "utf8" });
    assert.notEqual(second.status, 0);
    assert.match(second.stderr, /already exists|EEXIST/);
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(outputDir, { recursive: true, force: true });
  }
});

test("rejects overlapping roots and unknown ablation targets", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "oti-graph-"));
  try {
    await assert.rejects(discoverOtiAblation({ roots: [root, path.join(root, "nested")] }), /overlap/);
    const graph = await discoverOtiAblation({ roots: [root] });
    assert.throws(() => simulateOtiAblation(graph, ["not-a-node"]), /Unknown ablation candidate/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
