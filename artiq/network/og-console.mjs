import { NetworkCore, VirtualTransportAdapter } from "./og-core.mjs";
import { PathEngine } from "./og-path.mjs";
import { MeshCoordinator } from "./og-mesh.mjs";
import { createInitiator, acceptOffer } from "./og-tunnel.mjs";
import { OGQEntropy } from "./og-q.mjs";

const $ = id => document.getElementById(id);
const log = (title, detail, state = "ok") => {
  const item = document.createElement("article");
  item.className = "result " + state;
  const heading = document.createElement("strong");
  heading.textContent = title;
  const body = document.createElement("p");
  body.textContent = detail;
  item.append(heading, body);
  $("results").prepend(item);
};
$("browserState").textContent = navigator.onLine
  ? "Browser reports online · upstream not independently verified"
  : "Browser reports offline · local functions remain available";
window.addEventListener("online", () => $("browserState").textContent = "Browser reports online · upstream not independently verified");
window.addEventListener("offline", () => $("browserState").textContent = "Browser reports offline · local functions remain available");

$("runTest").addEventListener("click", async () => {
  $("runTest").disabled = true;
  $("runTest").textContent = "Running local checks…";
  $("results").replaceChildren();
  try {
    const core = new NetworkCore();
    const uplinks = new VirtualTransportAdapter("virtual-uplink", [
      { id: "stl-uplink-a", state: "connected", authorized: true, internet: true, latencyMs: 24, lossPercent: 0.2, costPerGb: 1.2, priority: 1 },
      { id: "stl-uplink-b", state: "connected", authorized: true, internet: true, latencyMs: 48, lossPercent: 0.1, costPerGb: 0.4 }
    ]);
    core.registerTransport(uplinks);
    const snapshot = await core.discover();
    log("OG-CORE", snapshot.links.length + " simulated links discovered; " + snapshot.internetCandidates + " simulated upstream candidates.");

    const path = new PathEngine().select(snapshot.links);
    if (!path.selected) throw new Error("No eligible simulated upstream path");
    log("OG-PATH", "Selected " + path.selected.id + " using latency/loss/cost policy. This is a virtual path decision.");

    const mesh = new MeshCoordinator();
    ["stl-gateway", "stl-relay-west", "stl-client"].forEach(id => mesh.addNode({ id }));
    mesh.addLink({ from: "stl-gateway", to: "stl-relay-west", cost: 2, permitted: true });
    mesh.addLink({ from: "stl-relay-west", to: "stl-client", cost: 3, permitted: true });
    mesh.addLink({ from: "stl-gateway", to: "stl-client", cost: 20, permitted: true });
    const route = mesh.route("stl-gateway", "stl-client");
    if (!route || route.hops !== 2) throw new Error("Mesh route selection failed");
    log("OG-MESH", route.nodes.join(" → ") + " · " + route.hops + " hops · cost " + route.cost + ". Virtual topology only.");

    const initiator = await createInitiator();
    const responder = await acceptOffer(initiator.offer);
    const left = await initiator.complete(responder.answer);
    const packet = await left.seal("7'OG local encrypted tunnel self-test");
    const received = await responder.session.open(packet);
    if (received !== "7'OG local encrypted tunnel self-test") throw new Error("Tunnel round-trip mismatch");
    let replayRejected = false;
    try { await responder.session.open(packet); } catch { replayRejected = true; }
    left.close();
    responder.session.close();
    if (!replayRejected) throw new Error("Tunnel replay protection check failed");
    log("OG-TUNNEL", "ECDH/HKDF/AES-GCM handshake, encrypted round-trip and replay rejection passed locally.");

    const entropy = new OGQEntropy();
    const bytes = entropy.randomBytes(32);
    if (bytes.length !== 32) throw new Error("OG-Q entropy adapter failed");
    log("OG-Q", "32 bytes obtained through Web Crypto. " + entropy.status().classification + "; quantum hardware not claimed.");

    log("SELF-TEST COMPLETE", "All five software checks passed. No radio, CBRS transmission, remote peer, external route or live ISP service was activated.");
    $("testStatus").textContent = "PASS · local software self-test only";
  } catch (error) {
    log("SELF-TEST FAILED", error.message, "error");
    $("testStatus").textContent = "FAIL · " + error.message;
  } finally {
    $("runTest").disabled = false;
    $("runTest").textContent = "Run local network self-test";
  }
});
