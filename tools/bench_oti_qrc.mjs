import { performance } from "node:perf_hooks";
import {
  createOtiQuantumIdentity,
  createOtiQuantumInitiator,
  acceptOtiQuantumOffer
} from "../artiq/network/oti-quantum-channel.mjs";

const count = Math.max(1, Math.min(4096, Number(process.argv[2] || 512)));
const frameBytes = Math.max(64, Math.min(64 * 1024, Number(process.argv[3] || 4096)));
const concurrency = Math.max(1, Math.min(32, Number(process.argv[4] || 8)));
if (Number(process.versions.node.split(".")[0]) < 24) {
  throw new Error("OTI-QRC benchmark requires Node.js 24.7 or newer");
}
const alice = createOtiQuantumIdentity({ id: "benchmark-initiator" });
const bob = createOtiQuantumIdentity({ id: "benchmark-responder" });
const initiator = createOtiQuantumInitiator({
  identity: alice,
  trustedResponders: new Map([[bob.fingerprint, bob.publicKey]])
});
const accepted = await acceptOtiQuantumOffer(initiator.offer, {
  identity: bob,
  trustedInitiators: new Map([[alice.fingerprint, alice.publicKey]])
});
const tx = await initiator.complete(accepted.response);
const rx = accepted.session;
const payload = Buffer.alloc(frameBytes, 0x5a);
let processed = 0;
const started = performance.now();
while (processed < count) {
  const n = Math.min(256, count - processed);
  const items = Array.from({ length: n }, () => ({ payload, aad: Buffer.from("oti-benchmark-v1") }));
  const frames = await tx.sealBatch(items, { concurrency });
  const opened = await rx.openBatch(frames);
  if (opened.length !== n || opened.some(x => x.length !== frameBytes)) throw new Error("Benchmark integrity check failed");
  processed += n;
}
const elapsedMs = performance.now() - started;
const totalBytes = count * frameBytes;
console.log(JSON.stringify({
  suite: tx.suite,
  node: process.version,
  frames: count,
  bytesPerFrame: frameBytes,
  concurrency,
  totalBytes,
  elapsedMs: Number(elapsedMs.toFixed(2)),
  framesPerSecond: Number((count * 1000 / elapsedMs).toFixed(2)),
  megabytesPerSecond: Number((totalBytes / 1048576 * 1000 / elapsedMs).toFixed(2)),
  integrity: "verified"
}, null, 2));
tx.close();
rx.close();
