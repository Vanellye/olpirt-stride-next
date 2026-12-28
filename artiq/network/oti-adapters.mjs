import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const ALLOWED_RUNTIMES = new Set(["node", "bash"]);

export async function readOtiAdapterManifest(file) {
  const absolute = path.resolve(file);
  const manifest = JSON.parse(await fs.readFile(absolute, "utf8"));
  if (manifest.schema !== "oti-adapters/v1" || !Array.isArray(manifest.adapters)) throw new Error("Invalid OTI adapter manifest");
  const ids = new Set();
  for (const adapter of manifest.adapters) {
    if (!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(adapter.id) || ids.has(adapter.id)) throw new Error("Invalid or duplicate adapter id");
    ids.add(adapter.id);
    if (!ALLOWED_RUNTIMES.has(adapter.runtime)) throw new Error("Runtime is not allowlisted: " + adapter.runtime);
    if (typeof adapter.executable !== "string" || !path.isAbsolute(adapter.executable)) throw new Error("Adapter executable must be an absolute path");
    if (typeof adapter.entry !== "string" || !path.isAbsolute(adapter.entry)) throw new Error("Adapter entry must be an absolute path");
    if (!/^[a-f0-9]{64}$/.test(adapter.sha256)) throw new Error("Adapter must pin a SHA-256 digest");
    if (!Array.isArray(adapter.args) || adapter.args.some(x => typeof x !== "string")) throw new Error("Adapter args must be strings");
  }
  return manifest;
}

export async function listOtiAdapters(file) {
  const manifest = await readOtiAdapterManifest(file);
  return manifest.adapters.map(({ id, runtime, executable, entry, sha256, approved = false, autostart = false }) =>
    ({ id, runtime, executable, entry, sha256, approved, autostart }));
}

export async function runOtiAdapter({ file, id, approve = false, signal } = {}) {
  const manifest = await readOtiAdapterManifest(file);
  const adapter = manifest.adapters.find(item => item.id === id);
  if (!adapter) throw new Error("Unknown adapter: " + id);
  if (adapter.approved !== true || approve !== true) throw new Error("Adapter requires both a reviewed approved:true manifest entry and --approve");
  const entry = await fs.realpath(adapter.entry);
  const bytes = await fs.readFile(entry);
  if (hash(bytes) !== adapter.sha256) throw new Error("Adapter entry digest mismatch");
  const executable = await fs.realpath(adapter.executable);
  const cwd = adapter.cwd ? await fs.realpath(adapter.cwd) : path.dirname(entry);
  const args = adapter.runtime === "node" ? [entry, ...adapter.args] : [entry, ...adapter.args];
  return await new Promise((resolve, reject) => {
    const child = spawn(executable, args, {
      cwd, shell: false, windowsHide: true, stdio: "inherit",
      env: { PATH: process.env.PATH || "", HOME: process.env.HOME || "", PREFIX: process.env.PREFIX || "", TMPDIR: process.env.TMPDIR || "" },
      signal
    });
    child.once("error", reject);
    child.once("exit", (code, childSignal) => {
      if (code === 0) resolve({ id, code, signal: childSignal });
      else reject(new Error("Adapter exited: code=" + code + " signal=" + childSignal));
    });
  });
}
