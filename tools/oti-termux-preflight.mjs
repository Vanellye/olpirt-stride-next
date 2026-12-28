#!/usr/bin/env node
import { access } from "node:fs/promises";
import { constants } from "node:fs";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { inspectOtiCryptoCapabilities } from "./oti-capabilities.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const required = [
  "tools/og-serve.mjs",
  "tools/oti.mjs",
  "tools/oti-capabilities.mjs",
  "artiq/network/oti-headless.mjs",
  "artiq/network/oti-fabric.mjs",
  "artiq/network/oti-quantum-peer.mjs"
];
const failures = [];
const major = Number(process.versions.node.split(".")[0]);
const minor = Number(process.versions.node.split(".")[1]);
const nodeOk = major > 24 || (major === 24 && minor >= 7);
const arch = process.arch;
const ports = [8877, 8878];

process.stdout.write("7'OG native host preflight (read-only)\\n");
process.stdout.write("Node: " + process.version + " (" + arch + ")\\n");
if (!nodeOk) failures.push("Node 24.7+ required by current hybrid crypto implementation");
if (arch !== "arm64") process.stdout.write("NOTICE: expected Termux target is arm64/aarch64; current host is " + arch + "\\n");

for (const file of required) {
  try { await access(resolve(root, file), constants.R_OK); process.stdout.write("OK file " + file + "\\n"); }
  catch { failures.push("Missing required file: " + file); }
}

function checkPort(port) {
  return new Promise(resolveResult => {
    const server = createServer();
    server.once("error", error => resolveResult({ port, available: false, reason: error.code || error.message }));
    server.listen(port, "127.0.0.1", () => server.close(() => resolveResult({ port, available: true })));
  });
}
for (const result of await Promise.all(ports.map(checkPort))) {
  process.stdout.write((result.available ? "OK" : "BUSY") + " 127.0.0.1:" + result.port + (result.reason ? " (" + result.reason + ")" : "") + "\\n");
  if (!result.available) failures.push("Port " + result.port + " already has an owner; identify it before starting another service");
}
const capabilities = inspectOtiCryptoCapabilities();
process.stdout.write("Crypto capabilities: " + JSON.stringify(capabilities) + "\\n");
if (!nodeOk || failures.length) {
  process.stderr.write("PREFLIGHT BLOCKED\\n" + failures.map(x => "- " + x).join("\\n") + "\\n");
  process.exitCode = 1;
} else {
  process.stdout.write("PREFLIGHT READY: local host prerequisites only; no network or service activated.\\n");
}
