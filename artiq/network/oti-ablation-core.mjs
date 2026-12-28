import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

const SKIP = new Set([".git","node_modules",".gradle",".idea","build","dist","vendor",".next",".cache"]);
const SOURCE = new Set([".mjs",".cjs",".js",".ts",".tsx",".jsx",".json",".yaml",".yml",".toml",".sh",".bash",".py",".kt",".java",".c",".cc",".cpp",".h",".hpp",".og"]);
const hash = b => createHash("sha256").update(b).digest("hex");
const inside = (root, candidate) => {
  const rel = path.relative(root, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + path.sep) && !path.isAbsolute(rel));
};

function extractSpecifiers(source) {
  const found = new Set();
  const patterns = [
    /\bimport\s+(?:[^"'()]*?\s+from\s+)?["']([^"']+)["']/g,
    /\bexport\s+[^"']*?\s+from\s+["']([^"']+)["']/g,
    /\brequire\s*\(\s*["']([^"']+)["']\s*\)/g,
    /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g
  ];
  for (const pattern of patterns) for (const match of source.matchAll(pattern)) found.add(match[1]);
  return [...found].sort();
}

function packageDependencies(data, file) {
  const result = [];
  for (const field of ["dependencies","devDependencies","optionalDependencies","peerDependencies"]) {
    for (const [name, version] of Object.entries(data[field] || {})) {
      result.push({ from: file, specifier: name, kind: field, declaredVersion: String(version) });
    }
  }
  return result;
}

/**
 * Read-only static inventory. It never executes project code or changes source.
 * Static extraction is deliberately conservative and reports unresolved/dynamic
 * relationships instead of pretending to understand them.
 */
export async function discoverOtiAblation({ roots, maxFiles = 10000, maxBytes = 4 * 1024 * 1024 } = {}) {
  if (!Array.isArray(roots) || !roots.length) throw new TypeError("Explicit source roots are required");
  if (!Number.isSafeInteger(maxFiles) || maxFiles < 1 || maxFiles > 50000) throw new RangeError("Invalid maxFiles");
  const canonical = [];
  for (const root of roots) {
    const real = await fs.realpath(root);
    if (!(await fs.stat(real)).isDirectory()) throw new TypeError("Source root must be a directory");
    if (canonical.some(other => inside(other, real) || inside(real, other))) throw new Error("Source roots overlap");
    canonical.push(real);
  }

  const files = [];
  const skipped = [];
  for (const root of canonical) {
    async function walk(dir) {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      entries.sort((a,b) => a.name.localeCompare(b.name));
      for (const entry of entries) {
        const absolute = path.join(dir, entry.name);
        const relative = path.relative(root, absolute);
        if (entry.isSymbolicLink()) { skipped.push({ root, path: relative, reason: "symlink" }); continue; }
        if (entry.isDirectory()) {
          if (SKIP.has(entry.name)) { skipped.push({ root, path: relative, reason: "excluded_directory" }); continue; }
          if (files.length >= maxFiles) { skipped.push({ root, path: relative, reason: "file_limit" }); continue; }
          await walk(absolute);
          continue;
        }
        if (!entry.isFile() || !SOURCE.has(path.extname(entry.name).toLowerCase())) continue;
        if (files.length >= maxFiles) { skipped.push({ root, path: relative, reason: "file_limit" }); continue; }
        const stat = await fs.stat(absolute);
        if (stat.size > maxBytes) { skipped.push({ root, path: relative, reason: "size_limit" }); continue; }
        const bytes = await fs.readFile(absolute);
        const text = bytes.toString("utf8");
        files.push({ id: hash(Buffer.from(root + "\0" + relative)).slice(0,24), root, path: relative, absolute, bytes: bytes.length, sha256: hash(bytes), extension: path.extname(entry.name).toLowerCase(), specifiers: extractSpecifiers(text), packageDependencies: entry.name === "package.json" ? packageDependencies(JSON.parse(text), relative) : [] });
      }
    }
    await walk(root);
  }

  const byRootPath = new Map(files.map(f => [f.root + "\0" + f.path, f]));
  const byBasename = new Map();
  for (const file of files) {
    const base = path.basename(file.path);
    if (!byBasename.has(base)) byBasename.set(base, []);
    byBasename.get(base).push(file);
  }
  const edges = [];
  const unresolved = [];
  for (const file of files) {
    for (const specifier of file.specifiers) {
      if (!specifier.startsWith(".")) {
        edges.push({ from: file.id, fromPath: file.path, specifier, kind: "external-or-builtin", resolution: "unresolved-without-runtime-resolution" });
        continue;
      }
      const base = path.resolve(path.dirname(file.absolute), specifier);
      const candidates = [base, ...[".mjs",".js",".cjs",".ts",".json",".og"].map(ext => base + ext), ...["index.mjs","index.js","index.cjs","index.ts","index.json"].map(name => path.join(base,name))];
      const target = candidates.map(candidate => byRootPath.get(file.root + "\0" + path.relative(file.root,candidate))).find(Boolean);
      if (target) edges.push({ from: file.id, to: target.id, fromPath: file.path, toPath: target.path, specifier, kind: "static-relative-import", resolution: "resolved" });
      else unresolved.push({ from: file.id, fromPath: file.path, specifier, reason: "target_not_found_in_scanned_roots" });
    }
    for (const dep of file.packageDependencies) edges.push({ from: file.id, fromPath: file.path, specifier: dep.specifier, kind: dep.kind, declaredVersion: dep.declaredVersion, resolution: "declared-not-runtime-verified" });
  }

  const consumers = new Map(files.map(f => [f.id, 0]));
  for (const edge of edges) if (edge.to && consumers.has(edge.to)) consumers.set(edge.to, consumers.get(edge.to)+1);
  const nodes = files.map(({ absolute, specifiers, packageDependencies, ...f }) => ({
    ...f,
    dependencyCount: edges.filter(e => e.from === f.id).length,
    consumerCount: consumers.get(f.id) || 0,
    classification: f.extension === ".og" ? "language-source-candidate" : f.path.endsWith("package.json") ? "dependency-manifest" : "unclassified-source",
    ablationDecision: "undetermined",
    execution: "not-executed"
  }));
  return {
    schema: "oti-ablation-graph/v1",
    generatedAt: new Date().toISOString(),
    mode: "read-only-static-analysis",
    roots: canonical,
    nodes,
    edges,
    unresolved,
    skipped,
    limitations: [
      "Static import extraction does not capture computed/dynamic dependencies, reflection, generated code, runtime plugin loading, shell side effects, native linker behavior, or network-discovered dependencies.",
      "External package declarations are not proof of installed or runtime usage.",
      "No component is automatically classified as obsolete or safe to detach."
    ]
  };
}

export function simulateOtiAblation(graph, candidateIds = []) {
  if (graph?.schema !== "oti-ablation-graph/v1") throw new TypeError("Unsupported dependency graph");
  const selected = new Set(candidateIds);
  const known = new Set(graph.nodes.map(node => node.id));
  for (const id of selected) if (!known.has(id)) throw new Error("Unknown ablation candidate: " + id);
  const internalEdges = graph.edges.filter(edge => edge.to);
  const cutEdges = internalEdges.filter(edge => selected.has(edge.from) !== selected.has(edge.to));
  const removedNodes = graph.nodes.filter(node => selected.has(node.id));
  const remaining = graph.nodes.filter(node => !selected.has(node.id));
  const stranded = remaining.filter(node => internalEdges.some(edge => edge.from === node.id && selected.has(edge.to)));
  return {
    schema: "oti-ablation-simulation/v1",
    mode: "dry-run-only",
    selected: [...selected],
    removedNodes: removedNodes.map(n => ({ id:n.id, path:n.path })),
    cutEdges,
    potentiallyStrandedConsumers: stranded.map(n => ({ id:n.id, path:n.path })),
    unresolvedDependencies: graph.unresolved.filter(edge => selected.has(edge.from)),
    mutationPerformed: false,
    recommendation: stranded.length || cutEdges.length ? "review-replacements-and-contract-tests-before-detachment" : "candidate-has-no-resolved-internal-edge-impact; runtime-validation-still-required"
  };
}
