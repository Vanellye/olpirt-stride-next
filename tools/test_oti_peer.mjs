import test from "node:test";
import assert from "node:assert/strict";
import { encodePeerFrame, PeerFrameDecoder, createOtiPeerServer, sendOtiPeerEnvelope } from "../artiq/network/oti-peer.mjs";

test("OTI peer framing handles fragmented and coalesced frames", () => {
  const first = encodePeerFrame({ type: "one", n: 1 });
  const second = encodePeerFrame({ type: "two", n: 2 });
  const decoder = new PeerFrameDecoder();
  assert.deepEqual(decoder.push(first.subarray(0, 3)), []);
  assert.equal(decoder.pendingBytes, 3);
  assert.deepEqual(decoder.push(Buffer.concat([first.subarray(3), second])), [
    { type: "one", n: 1 },
    { type: "two", n: 2 }
  ]);
  assert.equal(decoder.pendingBytes, 0);
});

test("OTI peer framing rejects oversized and malformed frame lengths", () => {
  assert.throws(() => encodePeerFrame({ payload: "x".repeat(100) }, 16), /size policy/);
  const decoder = new PeerFrameDecoder({ maxFrameBytes: 16 });
  const invalid = Buffer.alloc(4);
  invalid.writeUInt32BE(17, 0);
  assert.throws(() => decoder.push(invalid), /frame length/);
});

test("OTI peer endpoints fail closed without mutual-TLS identity material and pins", async () => {
  await assert.rejects(() => createOtiPeerServer(), /Mutual TLS key/);
  await assert.rejects(() => createOtiPeerServer({
    key: "key", cert: "cert", ca: "ca",
    allowedPeerFingerprints: new Set(), trustedKeys: new Map()
  }), /fingerprint allowlist/);
  await assert.rejects(() => sendOtiPeerEnvelope({ host: "127.0.0.1", port: 8877 }), /credentials/);
});
