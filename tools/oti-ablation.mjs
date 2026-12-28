#!/usr/bin/env node
import path from "node:path";
import { promises as fs } from "node:fs";
import { discoverOtiAblation, simulateOtiAblation } from "../artiq/network/oti-ablation-core.mjs";

const [command, ...args] = process.argv.slice(2);
function values(name) {
  const out = [];
  for (let i=0;i<args.length;i++) if (args[i] === name && args[i+1]) out.push(args[++i]);
  return out;
}
function option(name) { const i=args.indexOf(name); return i<0 ? null : args[i+1] || null; }
async function main() {
  if (command === "discover") {
    const roots = values("--root").map(value => path.resolve(value));
    const output = option("--output");
    if (!roots.length || !output) throw new Error("discover requires --root <directory> and --output <file>");
    const graph = await discoverOtiAblation({ roots });
    const outputPath = path.resolve(output);
    await fs.mkdir(path.dirname(outputPath), { recursive: true, mode: 0o700 });
    await fs.writeFile(outputPath, JSON.stringify(graph, null, 2) + "\n", { flag: "wx", mode: 0o600 });
    process.stdout.write(JSON.stringify({ output: outputPath, nodes: graph.nodes.length, edges: graph.edges.length, unresolved: graph.unresolved.length, skipped: graph.skipped.length }) + "\n");
  } else if (command === "simulate") {
    const graphFile = option("--graph");
    const ids = values("--candidate");
    if (!graphFile || !ids.length) throw new Error("simulate requires --graph <file> and at least one --candidate <node-id>");
    const graph = JSON.parse(await fs.readFile(path.resolve(graphFile), "utf8"));
    const result = simulateOtiAblation(graph, ids);
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  } else {
    process.stdout.write("OG ablation reverse-engineering CLI\n  node tools/oti-ablation.mjs discover --root <dir> [--root <dir>] --output <new-file>\n  node tools/oti-ablation.mjs simulate --graph <file> --candidate <node-id>\n");
  }
}
main().catch(error => { process.stderr.write("OG ablation: " + error.message + "\n"); process.exitCode=1; });
