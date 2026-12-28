import test from "node:test";
import assert from "node:assert/strict";
import { NetworkCore, VirtualTransportAdapter } from "../artiq/network/og-core.mjs";
import { PathEngine } from "../artiq/network/og-path.mjs";
import { MeshCoordinator } from "../artiq/network/og-mesh.mjs";
import { createInitiator, acceptOffer } from "../artiq/network/og-tunnel.mjs";
import { OGQEntropy } from "../artiq/network/og-q.mjs";

test("OG-CORE discovers virtual transport links without claiming physical hardware", async () => {
  const core = new NetworkCore();
  core.registerTransport(new VirtualTransportAdapter("test", [
    { id: "uplink-1", state: "connected", authorized: true, internet: true }
  ]));
  const result = await core.discover();
  assert.equal(result.links.length, 1);
  assert.equal(result.links[0].simulated, true);
  assert.equal(result.internetCandidates, 1);
});

test("OG-PATH selects the best eligible authorized upstream and excludes unauthorized links", () => {
  const result = new PathEngine().select([
    { id: "slow", state: "connected", authorized: true, internet: true, latencyMs: 90, lossPercent: 1, costPerGb: 1 },
    { id: "fast", state: "connected", authorized: true, internet: true, latencyMs: 20, lossPercent: 0.2, costPerGb: 1 },
    { id: "blocked", state: "connected", authorized: false, internet: true, latencyMs: 1 },
    { id: "unknown-auth", state: "connected", internet: true, latencyMs: 2 }
  ]);
  assert.equal(result.selected.id, "fast");
  assert.equal(result.ranked.find(x => x.id === "blocked").eligible, false);
  assert.equal(result.ranked.find(x => x.id === "unknown-auth").eligible, false);
});

test("OG-MESH computes a permitted shortest route and excludes prohibited edges", () => {
  const mesh = new MeshCoordinator();
  ["a", "b", "c", "d"].forEach(id => mesh.addNode({ id }));
  mesh.addLink({ from: "a", to: "b", cost: 2, permitted: true });
  mesh.addLink({ from: "b", to: "c", cost: 2, permitted: true });
  mesh.addLink({ from: "a", to: "c", cost: 9, permitted: true });
  mesh.addLink({ from: "c", to: "d", cost: 1, permitted: false });
  mesh.addLink({ from: "a", to: "d", cost: 1 });
  assert.deepEqual(mesh.route("a", "c").nodes, ["a", "b", "c"]);
  assert.equal(mesh.route("a", "d"), null);
});

test("OG-TUNNEL performs an encrypted round trip and rejects replay", async () => {
  const initiator = await createInitiator();
  const responder = await acceptOffer(initiator.offer);
  const left = await initiator.complete(responder.answer);
  const envelope = await left.seal("7OG tunnel test");
  assert.equal(await responder.session.open(envelope), "7OG tunnel test");
  await assert.rejects(() => responder.session.open(envelope), /Replay/);
  left.close();
  responder.session.close();
});

test("OG-Q reports classical Web Crypto entropy without quantum claims", () => {
  const entropy = new OGQEntropy();
  assert.equal(entropy.randomBytes(32).length, 32);
  assert.equal(entropy.status().quantumHardware, false);
  assert.equal(entropy.status().hardwareAttestation, false);
  assert.throws(() => entropy.randomBytes(0), RangeError);
});
