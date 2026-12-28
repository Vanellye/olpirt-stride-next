import test from "node:test";
import assert from "node:assert/strict";
import { TransientFabric, VirtualContactAdapter } from "../artiq/network/oti-fabric.mjs";
import { DelayTolerantQueue } from "../artiq/network/oti-dtn.mjs";
import { BroadcastIngest, VirtualBroadcastSource } from "../artiq/network/oti-broadcast.mjs";
import { ProviderControlPlane } from "../artiq/network/oti-provider.mjs";

test("OTI fabric ranks time-bounded authorized upstream opportunities only", async () => {
  let now = 1000;
  const fabric = new TransientFabric();
  fabric.register(new VirtualContactAdapter("virtual", [
    { id: "good", expiresAt: 5000, authorized: true, upstream: true, latencyMs: 20, reliability: .99, capacityBps: 1e6 },
    { id: "unauthorized", expiresAt: 5000, authorized: false, upstream: true },
    { id: "expired", expiresAt: 900, authorized: true, upstream: true }
  ]));
  await fabric.refresh(now);
  assert.equal(fabric.snapshot(now).authorizedUpstreams, 1);
  assert.equal(fabric.rank(now).filter(x => x.eligible).length, 1);
  await assert.rejects(() => fabric.open("unauthorized", now), /not explicitly authorized/);
  const session = await fabric.open("good", now);
  assert.equal(session.simulated, true);
  now = 6000;
  assert.equal(fabric.snapshot(now).leases.length, 0);
});

test("OTI DTN queue preserves payload digest, leases, acknowledges and expires", () => {
  let now = 100;
  const queue = new DelayTolerantQueue({ maxBytes: 100, maxItemBytes: 50, clock: () => now });
  const receipt = queue.enqueue({ payload: "hello", destination: "peer-a", ttlMs: 50 });
  const [item] = queue.lease();
  assert.equal(item.digest, receipt.digest);
  assert.equal(queue.acknowledge(item.id, "wrong"), false);
  assert.equal(queue.retry(item.id), true);
  const [again] = queue.lease();
  assert.equal(queue.acknowledge(again.id, receipt.digest), true);
  queue.enqueue({ payload: "later", destination: "peer-b", ttlMs: 10 });
  now += 11;
  assert.equal(queue.stats().count, 0);
});

test("OTI broadcast accepts only explicitly authorized adapters and records provenance", async () => {
  const ingest = new BroadcastIngest();
  assert.throws(() => ingest.register({ id: "no", subscribe: async () => {}, authorized: false }), /authorized/);
  ingest.register(new VirtualBroadcastSource({ frames: [{ payload: "weather", sequence: 7, signatureVerified: true }] }));
  const received = [];
  await ingest.receive("virtual-broadcast", frame => received.push(frame));
  assert.equal(received.length, 1);
  assert.equal(received[0].sequence, 7);
  assert.equal(received[0].provenance.signatureVerified, false);
});

test("OTI provider control plane refuses activation without authorization", () => {
  const provider = new ProviderControlPlane();
  provider.addPlan({ id: "basic", name: "Basic", downBps: 25_000_000, upBps: 5_000_000, monthlyBytes: 1000 });
  provider.provisionSubscriber({ id: "subscriber-1", planId: "basic", status: "pending" });
  assert.throws(() => provider.openSession("subscriber-1"), /not authorized/);
  assert.throws(() => provider.provisionSubscriber({ id: "subscriber-2", planId: "basic", status: "active" }), /explicit authorization/);
  assert.equal(provider.snapshot().liveInternetService, false);
});
