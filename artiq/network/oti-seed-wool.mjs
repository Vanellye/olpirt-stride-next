import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

const EXCLUDED_DIRS = new Set([".git","node_modules",".ssh",".gnupg",".config","Android","data","cache","vendor","dist","build"]);
const SECRET_NAME = /(^|[._-])(secret|credential|password|passwd|token|private[-_]?key|wallet|keystore|mnemonic|seedphrase)([._-]|$)|(^|\.)env($|\.)/i;
const ALLOWED_EXTENSIONS = new Set([".og",".mjs",".js",".cjs",".json",".md",".txt",".yaml",".yml",".toml",".wasm",".h",".hpp",".c",".cc",".cpp",".kt",".sh"]);
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");

function inside(parent, child) {
  const relative = path.relative(parent, child);
  return relative === "" || (!relative.startsWith(".." + path.sep) && relative !== ".." && !path.isAbsolute(relative));
}

/**
 * Non-destructive ablation harvest. Only caller-supplied roots are inspected.
 * Symlinks, secrets, databases, binaries outside the allowlist, and oversized
 * files are skipped. Source files are never modified or executed.
 */
export async function harvestOtiSeeds({ roots, storeDir, maxFileBytes = 2 * 1024 * 1024, maxFiles = 500 } = {}) {
  if (!Array.isArray(roots) || roots.length === 0) throw new TypeError("Provide at least one explicit source root");
  if (typeof storeDir !== "string" || !path.isAbsolute(storeDir)) throw new TypeError("storeDir must be an absolute path");
  if (!Number.isSafeInteger(maxFileBytes) || maxFileBytes < 1 || maxFileBytes > 16 * 1024 * 1024) throw new RangeError("maxFileBytes must be 1..16777216");
  if (!Number.isSafeInteger(maxFiles) || maxFiles < 1 || maxFiles > 5000) throw new RangeError("maxFiles must be 1..5000");

  const canonicalRoots = [];
  for (const root of roots) {
    const real = await fs.realpath(root);
    const stat = await fs.stat(real);
    if (!stat.isDirectory()) throw new TypeError("Every source root must be a directory");
    if (inside(real, storeDir) || inside(storeDir, real)) throw new Error("Source roots and seed store must not overlap");
    canonicalRoots.push(real);
  }
  await fs.mkdir(storeDir, { recursive: true, mode: 0o700 });
  const records = [];
  const skipped = [];
  const seen = new Set();

  async function walk(root, current) {
    if (records.length >= maxFiles) { skipped.push({ path: current, reason: "file_limit" }); return; }
    const entries = await fs.readdir(current, { withFileTypes: true });
    entries.sort((a,b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (records.length >= maxFiles) { skipped.push({ path: current, reason: "file_limit" }); break; }
      const absolute = path.join(current, entry.name);
      const relative = path.relative(root, absolute);
      if (entry.isSymbolicLink()) { skipped.push({ path: relative, reason: "symlink" }); continue; }
      if (entry.isDirectory()) {
        if (EXCLUDED_DIRS.has(entry.name) || SECRET_NAME.test(entry.name)) { skipped.push({ path: relative, reason: "excluded_directory" }); continue; }
        await walk(root, absolute);
        continue;
      }
      if (!entry.isFile()) continue;
      if (SECRET_NAME.test(entry.name)) { skipped.push({ path: relative, reason: "sensitive_name" }); continue; }
      const ext = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) { skipped.push({ path: relative, reason: "extension_not_allowlisted" }); continue; }
      const stat = await fs.stat(absolute);
      if (stat.size > maxFileBytes) { skipped.push({ path: relative, reason: "size_limit" }); continue; }
      const bytes = await fs.readFile(absolute);
      const digest = sha256(bytes);
      if (seen.has(digest)) { skipped.push({ path: relative, reason: "duplicate_content", sha256: digest }); continue; }
      seen.add(digest);
      const objectPath = path.join(storeDir, "objects", digest.slice(0,2), digest);
      await fs.mkdir(path.dirname(objectPath), { recursive: true, mode: 0o700 });
      try { await fs.writeFile(objectPath, bytes, { flag: "wx", mode: 0o600 }); }
      catch (error) { if (error.code !== "EEXIST") throw error; }
      records.push({
        sourceRoot: root,
        sourceRelativePath: relative,
        object: path.relative(storeDir, objectPath),
        bytes: bytes.length,
        sha256: digest,
        classification: ext === ".og" ? "og-source-candidate" : "source-candidate",
        execution: "not-executed"
      });
    }
  }
  for (const root of canonicalRoots) await walk(root, root);
  const manifest = {
    schema: "oti-seed-wool/v1",
    createdAt: new Date().toISOString(),
    mode: "non-destructive-copy",
    roots: canonicalRoots,
    records,
    skipped
  };
  const manifestPath = path.join(storeDir, "wool-manifest.json");
  const temporary = manifestPath + ".tmp";
  await fs.writeFile(temporary, JSON.stringify(manifest, null, 2) + "\n", { mode: 0o600 });
  await fs.rename(temporary, manifestPath);
  return { manifestPath, harvested: records.length, skipped: skipped.length, manifest };
}

export async function verifyOtiSeedManifest({ storeDir } = {}) {
  const manifestPath = path.join(storeDir, "wool-manifest.json");
  const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  if (manifest.schema !== "oti-seed-wool/v1" || !Array.isArray(manifest.records)) throw new Error("Unsupported seed manifest");
  const results = [];
  for (const record of manifest.records) {
    const objectPath = path.resolve(storeDir, record.object);
    if (!inside(path.resolve(storeDir), objectPath)) throw new Error("Manifest object path escapes seed store");
    const bytes = await fs.readFile(objectPath);
    const actual = sha256(bytes);
    results.push({ sourceRelativePath: record.sourceRelativePath, expected: record.sha256, actual, valid: actual === record.sha256 });
  }
  return { valid: results.every(x => x.valid), checked: results.length, results };
}
