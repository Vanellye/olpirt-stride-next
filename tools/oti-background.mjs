#!/usr/bin/env node
import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { listOtiAdapters } from "../artiq/network/oti-adapters.mjs";

const [command, id, manifestArg] = process.argv.slice(2);
if (id && !/^[a-z0-9][a-z0-9._-]{0,63}$/.test(id)) {
  process.stderr.write("Invalid adapter id\\n");
  process.exit(2);
}
const root = path.join(os.homedir(), ".oti", "background");
const pidFile = path.join(root, "adapter-" + (id || "unknown") + ".json");
const worker = path.resolve("tools/oti-adapter-worker.mjs");

async function readPidRecord() {
  try { return JSON.parse(await fs.readFile(pidFile, "utf8")); }
  catch (error) { if (error.code === "ENOENT") return null; throw error; }
}
async function isOurWorker(pid) {
  try {
    const commandLine = await fs.readFile("/proc/" + pid + "/cmdline", "utf8");
    return commandLine.includes(worker);
  } catch { return false; }
}
async function main() {
  if (!["start","stop","status"].includes(command) || !id) {
    throw new Error("Usage: node tools/oti-background.mjs <start|stop|status> <adapter-id> [manifest-path]");
  }
  await fs.mkdir(root, { recursive: true, mode: 0o700 });
  const record = await readPidRecord();
  if (command === "status") {
    if (!record || !(await isOurWorker(record.pid))) {
      process.stdout.write(JSON.stringify({ id, running: false }) + "\n");
      return;
    }
    process.stdout.write(JSON.stringify({ ...record, running: true }) + "\n");
    return;
  }
  if (command === "stop") {
    if (!record || !(await isOurWorker(record.pid))) {
      await fs.rm(pidFile, { force: true });
      process.stdout.write("not-running\n");
      return;
    }
    process.kill(record.pid, "SIGTERM");
    await fs.rm(pidFile, { force: true });
    process.stdout.write("stop-requested\n");
    return;
  }
  if (!manifestArg) throw new Error("start requires a manifest path");
  const manifest = path.resolve(manifestArg);
  const adapters = await listOtiAdapters(manifest);
  const adapter = adapters.find(item => item.id === id);
  if (!adapter) throw new Error("Unknown adapter: " + id);
  if (adapter.approved !== true) throw new Error("Adapter must be explicitly approved in the local manifest");
  if (record && await isOurWorker(record.pid)) throw new Error("Adapter already running");
  const logFile = path.join(root, "adapter-" + id + ".log");
  const log = await fs.open(logFile, "a", 0o600);
  const child = spawn(process.execPath, [worker, manifest, id], {
    cwd: path.resolve("."),
    detached: true,
    shell: false,
    stdio: ["ignore", log.fd, log.fd],
    env: { PATH: process.env.PATH || "", HOME: os.homedir(), PREFIX: process.env.PREFIX || "", TMPDIR: process.env.TMPDIR || "" }
  });
  await log.close();
  if (!child.pid) throw new Error("Unable to start adapter worker");
  child.unref();
  const next = { id, pid: child.pid, manifest, worker, logFile, startedAt: new Date().toISOString() };
  const temp = pidFile + ".tmp";
  await fs.writeFile(temp, JSON.stringify(next, null, 2) + "\n", { mode: 0o600 });
  await fs.rename(temp, pidFile);
  process.stdout.write(JSON.stringify({ ...next, running: true }) + "\n");
}
main().catch(error => {
  process.stderr.write("OTI background: " + error.message + "\n");
  process.exitCode = 1;
});
