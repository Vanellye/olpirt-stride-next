#!/usr/bin/env node
import { randomBytes } from "node:crypto";
import { createOtiHeadlessServer } from "../artiq/network/oti-headless.mjs";
import { OTI_ALGORITHM_PROFILES } from "../artiq/network/oti-algorithm-switcher.mjs";
import { inspectOtiCryptoCapabilities } from "./oti-capabilities.mjs";

const [command = "help", ...args] = process.argv.slice(2);
const usage = () => process.stdout.write([
  "OTI headless control",
  "  node tools/oti.mjs status",
  "  node tools/oti.mjs profiles",
  "  node tools/oti.mjs capabilities",
  "  OTI_API_TOKEN=<32+ bytes> node tools/oti.mjs serve [port]",
  "  node tools/oti.mjs token",
  "",
  "The API binds to 127.0.0.1 only and is read-only."
].join("\n") + "\n");

if (command === "help" || command === "--help" || command === "-h") usage();
else if (command === "token") process.stdout.write(randomBytes(32).toString("hex") + "\n");
else if (command === "profiles") {
  for (const profile of OTI_ALGORITHM_PROFILES) process.stdout.write(
    profile.id + "\t" + profile.name + "\t" + profile.runtime + "\t" + profile.kem.join("+") + "\n"
  );
} else if (command === "capabilities") {
  process.stdout.write(JSON.stringify(inspectOtiCryptoCapabilities(), null, 2) + "\\n");
} else if (command === "status") {
  process.stdout.write(JSON.stringify({
    service: "oti-headless", mode: "local-control-plane", internetService: false,
    profileCount: OTI_ALGORITHM_PROFILES.length,
    implementedAdaptersInCatalogue: OTI_ALGORITHM_PROFILES.filter(p => p.runtime !== "adapter-required").map(p => p.id),
    activation: "no-peer-session-activated"
  }, null, 2) + "\n");
} else if (command === "serve") {
  const token = process.env.OTI_API_TOKEN;
  const port = args[0] === undefined ? 8878 : Number(args[0]);
  if (!token || Buffer.byteLength(token, "utf8") < 32) {
    process.stderr.write("Set OTI_API_TOKEN to a secret of at least 32 bytes. Generate one with: node tools/oti.mjs token\n");
    process.exitCode = 2;
  } else {
    const server = createOtiHeadlessServer({ token, port });
    let stopping = false;
    const stop = signal => {
      if (stopping) return;
      stopping = true;
      process.stdout.write("Stopping OTI headless API (" + signal + ")…\n");
      server.close(error => {
        if (error) { process.stderr.write(error.message + "\n"); process.exitCode = 1; }
      });
    };
    process.once("SIGINT", () => stop("SIGINT"));
    process.once("SIGTERM", () => stop("SIGTERM"));
    server.listen(port, "127.0.0.1", () => {
      process.stdout.write("OTI headless API listening at http://127.0.0.1:" + port + "\n");
      process.stdout.write("GET /healthz (public); GET /v1/status and /v1/profiles (Bearer token required)\n");
      process.stdout.write("Loopback-only. No peer sessions or internet forwarding are activated.\n");
    });
    server.on("error", error => {
      process.stderr.write("OTI API failed: " + error.message + "\n");
      process.exitCode = 1;
    });
  }
} else { usage(); process.exitCode = 2; }
