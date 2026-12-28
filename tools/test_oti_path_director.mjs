import test from "node:test";
import assert from "node:assert/strict";
import { OtiPathDirector } from "../artiq/network/oti-path-director.mjs";

test("quantum-resilient policy fails closed for classical, stale and unauthorized routes", () => {
  const director = new OtiPathDirector({ requireHybridPostQuantum: true });
  director.register({ id: "classical", state: "connected", authorized: true, security: "classical", rttMs: 2 });
  director.register({ id: "untrusted", state: "connected", authorized: false, security: "hybrid-pq" });
  director.register({ id: "stale", state: "connected", authorized: true, security: "hybrid-pq", lastSeen: 1 });
  const result = director.plan({ bytes: 1200, now: Date.now(), staleAfterMs: 100 });
  assert.equal(result.selected, null);
  assert.equal(result.reason, "no-authorized-hybrid-pq-path");
});

test("director chooses a live authorized hybrid-PQ path using measured metrics", () => {
  const director = new OtiPathDirector();
  director.register({ id: "slow", state: "connected", authorized: true, security: "hybrid-pq", capacityMbps: 50, rttMs: 110, loss: 0.02, lastSeen: Date.now() });
  director.register({ id: "fast", state: "connected", authorized: true, security: "hybrid-pq", capacityMbps: 40, rttMs: 12, loss: 0.001, lastSeen: Date.now() });
  assert.equal(director.plan({ bytes: 4096, flow: "interactive" }).selected, "fast");
});

test("EWMA telemetry and multipath batch scheduling distribute work only over eligible routes", () => {
  const director = new OtiPathDirector({ requireHybridPostQuantum: true });
  director.register({ id: "a", state: "connected", authorized: true, security: "hybrid-pq", capacityMbps: 100, rttMs: 20, loss: 0, lastSeen: Date.now() });
  director.register({ id: "b", state: "connected", authorized: true, security: "hybrid-pq", capacityMbps: 30, rttMs: 50, loss: 0.01, lastSeen: Date.now() });
  director.register({ id: "blocked", state: "connected", authorized: false, security: "hybrid-pq", capacityMbps: 1000, lastSeen: Date.now() });
  const observed = director.observe("a", { rttMs: 10, loss: 0, inFlightBytes: 0 });
  assert.ok(observed.rttMs < 20);
  const batch = director.planBatch(Array.from({ length: 100 }, () => ({ bytes: 1200 })), { concurrency: 8 });
  assert.equal(batch.assignments.length, 100);
  assert.ok(batch.pathsUsed.includes("a"));
  assert.ok(batch.pathsUsed.includes("b"));
  assert.equal(batch.pathsUsed.includes("blocked"), false);
  assert.ok(batch.assignments.every(x => x.lane >= 0 && x.lane < 8));
});

test("director enforces inflight backpressure and explicit authorization", () => {
  const director = new OtiPathDirector();
  director.register({ id: "one", state: "connected", authorized: true, security: "hybrid-pq", maxInFlightBytes: 100, lastSeen: Date.now() });
  assert.equal(director.plan({ bytes: 100 }).selected, "one");
  assert.equal(director.plan({ bytes: 1 }).selected, null);
  assert.equal(director.release("one", 100), true);
  assert.equal(director.plan({ bytes: 1 }).selected, "one");
});

test("director never over-reserves path capacity for a single frame or batch", () => {
  const director = new OtiPathDirector();
  director.register({ id: "small", state: "connected", authorized: true, security: "hybrid-pq", maxInFlightBytes: 100, lastSeen: Date.now() });
  assert.equal(director.plan({ bytes: 101 }).selected, null);
  const batch = director.planBatch(Array.from({ length: 5 }, () => ({ bytes: 30 })), { concurrency: 2 });
  assert.equal(batch.assignments.length, 3);
  assert.equal(batch.unassigned, 2);
  assert.equal(director.snapshot("small").inFlightBytes, 90);
});
