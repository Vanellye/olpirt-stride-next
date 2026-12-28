import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, symlink, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { harvestOtiSeeds, verifyOtiSeedManifest } from "../artiq/network/oti-seed-wool.mjs";
import { listOtiAdapters, runOtiAdapter } from "../artiq/network/oti-adapters.mjs";

const temp = async () => mkdtemp(path.join(os.tmpdir(), "oti-ablation-"));
const digest = bytes => createHash("sha256").update(bytes).digest("hex");

test("harvest copies allowlisted files, preserves source, and records provenance", async () => {
  const root = await temp();
  const store = path.join(root, "seed-store");
  const source = path.join(root, "legacy");
  await mkdir(source);
  await writeFile(path.join(source, "language.og"), "Ɣơ/1\n");
  await writeFile(path.join(source, ".env"), "TOKEN=never-copy");
  await writeFile(path.join(source, "payload.bin"), Buffer.from([1,2,3]));
  try {
    const result = await harvestOtiSeeds({ roots: [source], storeDir: store });
    assert.equal(result.harvested, 1);
    assert.equal(await readFile(path.join(source, "language.og"), "utf8"), "Ɣơ/1\n");
    assert.ok(result.manifest.skipped.some(x => x.reason === "sensitive_name"));
    const verify = await verifyOtiSeedManifest({ storeDir: store });
    assert.equal(verify.valid, true);
    assert.equal(verify.checked, 1);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("harvest rejects overlapping roots and seed store", async () => {
  const root = await temp();
  try {
    await assert.rejects(harvestOtiSeeds({ roots: [root], storeDir: path.join(root, "inside") }), /must not overlap/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("harvest skips symlinks and duplicate content", async () => {
  const root = await temp();
  const source = path.join(root, "src");
  const store = path.join(root, "store");
  await mkdir(source);
  await writeFile(path.join(source, "a.og"), "same");
  await writeFile(path.join(source, "b.og"), "same");
  await symlink(path.join(source, "a.og"), path.join(source, "link.og"));
  try {
    const result = await harvestOtiSeeds({ roots: [source], storeDir: store });
    assert.equal(result.harvested, 1);
    assert.ok(result.manifest.skipped.some(x => x.reason === "symlink"));
    assert.ok(result.manifest.skipped.some(x => x.reason === "duplicate_content"));
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("adapter execution requires reviewed approval and a matching content digest", async () => {
  const root = await temp();
  const entry = path.join(root, "adapter.mjs");
  const manifest = path.join(root, "adapters.json");
  await writeFile(entry, "process.stdout.write('adapter-ok');\n");
  const bytes = await readFile(entry);
  const data = {
    schema: "oti-adapters/v1",
    adapters: [{
      id: "test-node", runtime: "node", executable: process.execPath,
      entry, args: [], sha256: digest(bytes), approved: false, autostart: false
    }]
  };
  await writeFile(manifest, JSON.stringify(data));
  try {
    assert.equal((await listOtiAdapters(manifest))[0].approved, false);
    await assert.rejects(runOtiAdapter({ file: manifest, id: "test-node", approve: true }), /approved:true/);
    data.adapters[0].approved = true;
    await writeFile(manifest, JSON.stringify(data));
    await writeFile(entry, "process.exit(0);\n");
    await assert.rejects(runOtiAdapter({ file: manifest, id: "test-node", approve: true }), /digest mismatch/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
