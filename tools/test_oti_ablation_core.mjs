import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { discoverOtiAblation, simulateOtiAblation } from "../artiq/network/oti-ablation-core.mjs";

test("discovers static imports and simulates cuts without mutation", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "oti-graph-"));
  try {
    await mkdir(path.join(root, "lib"));
    await writeFile(path.join(root, "main.mjs"), 'import "./lib/core.mjs";\n');
    await writeFile(path.join(root, "lib/core.mjs"), 'export const core = true;\n');
    await writeFile(path.join(root, "package.json"), JSON.stringify({ dependencies: { example: "^1.0.0" } }));
    const graph = await discoverOtiAblation({ roots: [root] });
    assert.equal(graph.schema, "oti-ablation-graph/v1");
    assert.ok(graph.edges.some(e => e.kind === "static-relative-import" && e.resolution === "resolved"));
    assert.ok(graph.edges.some(e => e.specifier === "example" && e.resolution === "declared-not-runtime-verified"));
    const target = graph.nodes.find(n => n.path === "lib/core.mjs");
    const simulation = simulateOtiAblation(graph, [target.id]);
    assert.equal(simulation.mutationPerformed, false);
    assert.equal(simulation.potentiallyStrandedConsumers.length, 1);
    assert.ok((await import("node:fs/promises")).readFile);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("rejects overlapping roots and unknown ablation targets", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "oti-graph-"));
  try {
    await assert.rejects(discoverOtiAblation({ roots: [root, path.join(root, "nested")] }), /overlap/);
    const graph = await discoverOtiAblation({ roots: [root] });
    assert.throws(() => simulateOtiAblation(graph, ["not-a-node"]), /Unknown ablation candidate/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
