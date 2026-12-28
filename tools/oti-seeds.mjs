#!/usr/bin/env node
import path from "node:path";
import { harvestOtiSeeds, verifyOtiSeedManifest } from "../artiq/network/oti-seed-wool.mjs";
import { listOtiAdapters, runOtiAdapter } from "../artiq/network/oti-adapters.mjs";

const [command, ...args] = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  return index < 0 ? fallback : args[index + 1];
};
const usage = () => process.stdout.write([
  "OTI ablation and adapter tools",
  "  node tools/oti-seeds.mjs harvest --root <directory> [--root <directory>] --store <absolute-directory>",
  "  node tools/oti-seeds.mjs verify --store <absolute-directory>",
  "  node tools/oti-seeds.mjs adapters --manifest <file>",
  "  node tools/oti-seeds.mjs run --manifest <file> --id <adapter-id> --approve",
  "Harvest copies allowlisted source files; it never deletes or executes source material."
].join("\n") + "\n");

try {
  if (command === "harvest") {
    const roots = [];
    for (let i=0;i<args.length;i++) if (args[i] === "--root" && args[i+1]) roots.push(path.resolve(args[++i]));
    const store = option("--store", null);
    if (!store) throw new Error("--store is required");
    const result = await harvestOtiSeeds({ roots, storeDir: path.resolve(store) });
    process.stdout.write(JSON.stringify({ manifestPath: result.manifestPath, harvested: result.harvested, skipped: result.skipped }, null, 2) + "\n");
  } else if (command === "verify") {
    const store = option("--store", null);
    if (!store) throw new Error("--store is required");
    const result = await verifyOtiSeedManifest({ storeDir: path.resolve(store) });
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    if (!result.valid) process.exitCode = 1;
  } else if (command === "adapters") {
    const manifest = option("--manifest", null);
    if (!manifest) throw new Error("--manifest is required");
    process.stdout.write(JSON.stringify(await listOtiAdapters(path.resolve(manifest)), null, 2) + "\n");
  } else if (command === "run") {
    const manifest = option("--manifest", null);
    const id = option("--id", null);
    if (!manifest || !id) throw new Error("--manifest and --id are required");
    const result = await runOtiAdapter({ file: path.resolve(manifest), id, approve: args.includes("--approve") });
    process.stdout.write(JSON.stringify(result) + "\n");
  } else usage();
} catch (error) {
  process.stderr.write("OTI: " + error.message + "\n");
  process.exitCode = 1;
}
