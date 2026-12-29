import test from "node:test";
import assert from "node:assert/strict";
import { classifyBackstitchEvent } from "../artiq/network/backstitch-quarantine.mjs";

const base = {
  eventId:"evt-01",
  observedAt:"2030-01-01T00:00:00.000Z",
  sourceId:"gateway-ingress",
  componentId:"oti-adapter",
  signal:"integrity_mismatch",
  evidenceDigest:"a".repeat(64),
  evidenceRef:"evidence:case-2030-01-01/evt-01",
  policyVersion:"pog/0.1"
};

test("classifies integrity mismatch as quarantine candidate without execution",()=>{
  const result=classifyBackstitchEvent(base);
  assert.equal(result.state,"QUARANTINE_CANDIDATE");
  assert.equal(result.learning.executePayload,false);
  assert.equal(result.learning.releaseFromQuarantine,false);
  assert.equal(result.learning.inferIntent,false);
});

test("classifies replay as hold and parser anomaly as review",()=>{
  assert.equal(classifyBackstitchEvent({...base,signal:"replay_detected"}).state,"HOLD");
  assert.equal(classifyBackstitchEvent({...base,signal:"parser_anomaly"}).state,"REVIEW");
});

test("rejects raw payload fields and unknown fields",()=>{
  assert.equal(classifyBackstitchEvent({...base,payload:"dangerous"}).reason,"unknown-fields");
});

test("rejects invalid digest, evidence reference and timestamp",()=>{
  assert.equal(classifyBackstitchEvent({...base,evidenceDigest:"not-a-hash"}).reason,"invalid-evidence-digest");
  assert.equal(classifyBackstitchEvent({...base,evidenceRef:"https://external.example/secret"}).reason,"invalid-evidence-reference");
  assert.equal(classifyBackstitchEvent({...base,observedAt:"yesterday"}).reason,"invalid-observed-time");
});

test("unknown signals are reviewed, not trusted or automatically attributed",()=>{
  const result=classifyBackstitchEvent({...base,signal:"novel-behavior"});
  assert.equal(result.state,"REVIEW");
  assert.equal(result.confidence,"unknown");
});

test("does not mutate input and is deterministic",()=>{
  const before=JSON.stringify(base);
  assert.deepEqual(classifyBackstitchEvent(base),classifyBackstitchEvent(base));
  assert.equal(JSON.stringify(base),before);
});
