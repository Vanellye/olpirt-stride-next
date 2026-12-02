import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const schema = JSON.parse(await readFile("schemas/research-record.schema.json", "utf8"));
const app = await readFile("research-console/app.js", "utf8");
const html = await readFile("research-console/index.html", "utf8");

test("research record schema declares evidence provenance", () => {
  assert.deepEqual(schema.properties.evidence.enum, ["measured", "published", "simulated", "hypothesis"]);
  assert.ok(schema.required.includes("evidence"));
  assert.ok(schema.required.includes("createdAt"));
});

test("quantum manifest is explicitly non-executing and provider-neutral", () => {
  assert.match(app, /provider:"unconfigured"/);
  assert.match(app, /execution:"not_submitted"/);
  assert.match(app, /evidenceClass:"computational_request_only"/);
  assert.match(app, /biologicalExposure:false/);
  assert.match(app, /dnaModification:false/);
  assert.match(app, /interventionControl:false/);
});

test("console communicates local-first and safety boundaries", () => {
  assert.match(html, /Floot-independent/i);
  assert.match(html, /biological/i);
});

test("no embedded provider credential or hard-coded job submission endpoint", () => {
  assert.doesNotMatch(app, /Bearer\s+[A-Za-z0-9._-]+/i);
  assert.doesNotMatch(app, /https?:\/\/[^\s"'\x60]*(?:quantinuum|qnexus)[^\s"'\x60]*/i);
});
