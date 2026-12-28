#!/usr/bin/env node
import path from "node:path";
import { runOtiAdapter } from "../artiq/network/oti-adapters.mjs";

const [manifest, id] = process.argv.slice(2);
if (!manifest || !id) {
  process.stderr.write("Usage: node tools/oti-adapter-worker.mjs <manifest> <adapter-id>\n");
  process.exit(2);
}
const controller = new AbortController();
let stopping = false;
const stop = signal => {
  if (stopping) return;
  stopping = true;
  process.stderr.write("Stopping adapter worker: " + signal + "\n");
  controller.abort();
};
process.once("SIGINT", () => stop("SIGINT"));
process.once("SIGTERM", () => stop("SIGTERM"));

try {
  const result = await runOtiAdapter({
    file: path.resolve(manifest),
    id,
    approve: true,
    signal: controller.signal
  });
  process.stdout.write(JSON.stringify(result) + "\n");
} catch (error) {
  if (!controller.signal.aborted) {
    process.stderr.write("Adapter worker failed: " + error.message + "\n");
    process.exitCode = 1;
  }
}
