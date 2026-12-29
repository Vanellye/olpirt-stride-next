#!/usr/bin/env node
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { discoverOtiAblation } from "../artiq/network/oti-ablation-core.mjs";
import { auditEthericalEvidence } from "../artiq/network/etherical-rrs.mjs";
import { appendReceipt } from "../artiq/network/persistent-receipts.mjs";

const args = process.argv.slice(2);
const option = name => { const i = args.indexOf(name); return i < 0 ? null : args[i + 1] || null; };
const roots = [];
for (let i = 0; i < args.length; i++) if (args[i] === "--root" && args[i + 1]) roots.push(path.resolve(args[++i]));
async function main() {
  if (args[0] !== "audit" || !roots.length || !option("--output")) {
    process.stderr.write("Usage: node tools/etherical-rrs.mjs audit --root <source-dir> [--root <source-dir>] --output <new-report.json> [--claims <claims.json>] [--receipts <receipt-dir>]\n");
    process.exitCode = 2;
    return;
  }
  const graph = await discoverOtiAblation({ roots });
  const claimsPath = option("--claims");
  const claims = claimsPath ? JSON.parse(await readFile(path.resolve(claimsPath), "utf8")) : [];
  const report = auditEthericalEvidence({ graph, claims });
  const graphDigest = createHash("sha256").update(JSON.stringify(graph)).digest("hex");
  const reportDigest = createHash("sha256").update(JSON.stringify(report)).digest("hex");
  const output = path.resolve(option("--output"));
  await mkdir(path.dirname(output), { recursive: true, mode: 0o700 });
  await writeFile(output, JSON.stringify({ ...report, sourceGraphDigest: graphDigest, reportDigest }, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  const receiptRoot = path.resolve(option("--receipts") || ".7og-receipts");
  const receipt = await appendReceipt({ root: receiptRoot, type: "rrs-static-audit", subject: graphDigest, actor: "operator-cli", evidenceRefs: [output, "report-sha256:" + reportDigest], payloadDigest: reportDigest });
  process.stdout.write(JSON.stringify({ output, graphDigest, reportDigest, findings: report.summary.total, receiptSequence: receipt.sequence, receiptHash: receipt.receiptHash }) + "\n");
}
main().catch(error => { process.stderr.write("Etherical RRS: " + error.message + "\n"); process.exitCode = 1; });
