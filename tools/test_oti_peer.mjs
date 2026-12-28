import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateKeyPairSync, X509Certificate, sign } from "node:crypto";
import { createEnvelope } from "../artiq/network/oti-envelope.mjs";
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

test("OTI peer delivers signed envelopes over pinned mutual TLS and rejects replay", async t => {
  try { execFileSync("openssl", ["version"], { stdio: "ignore" }); }
  catch { t.skip("OpenSSL CLI is unavailable for the mutual-TLS integration fixture"); return; }

  const dir = await mkdtemp(join(tmpdir(), "oti-peer-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const run = args => execFileSync("openssl", args, { cwd: dir, stdio: "ignore" });

  run(["req", "-x509", "-newkey", "rsa:2048", "-keyout", "ca.key", "-out", "ca.crt", "-nodes", "-subj", "/CN=OTI Test CA", "-days", "1"]);
  run(["req", "-newkey", "rsa:2048", "-keyout", "server.key", "-out", "server.csr", "-nodes", "-subj", "/CN=localhost", "-addext", "subjectAltName=IP:127.0.0.1,DNS:localhost"]);
  run(["x509", "-req", "-in", "server.csr", "-CA", "ca.crt", "-CAkey", "ca.key", "-CAcreateserial", "-out", "server.crt", "-days", "1", "-copy_extensions", "copy"]);
  run(["req", "-newkey", "rsa:2048", "-keyout", "client.key", "-out", "client.csr", "-nodes", "-subj", "/CN=OTI Test Client"]);
  run(["x509", "-req", "-in", "client.csr", "-CA", "ca.crt", "-CAkey", "ca.key", "-CAserial", "ca.srl", "-out", "client.crt", "-days", "1"]);

  const read = name => readFile(join(dir, name), "utf8");
  const [ca, serverKey, serverCert, clientKey, clientCert] = await Promise.all([
    read("ca.crt"), read("server.key"), read("server.crt"), read("client.key"), read("client.crt")
  ]);
  const serverFingerprint = new X509Certificate(serverCert).fingerprint256;
  const clientFingerprint = new X509Certificate(clientCert).fingerprint256;
  const identity = generateKeyPairSync("ed25519");
  const issuer = generateKeyPairSync("ed25519");
  const usedNonces = new Set();
  const makeInvitation = () => {
    const claims = { version: "og.invite.v1", issuer: "test-root", networkId: "oti-test", peerId: "stl-peer-client", certificateFingerprint: clientFingerprint, role: "member", notBefore: Date.now() - 1000, expiresAt: Date.now() + 60_000, nonce: crypto.randomUUID() };
    const bytes = Buffer.from(JSON.stringify([claims.version, claims.issuer, claims.networkId, claims.peerId, claims.certificateFingerprint.replaceAll(":", "").toLowerCase(), claims.role, claims.notBefore, claims.expiresAt, claims.nonce]));
    return { claims, signature: sign(null, bytes, issuer.privateKey).toString("base64url") };
  };
  const envelope = createEnvelope({ payload: "authenticated OTI peer payload", senderId: "stl-peer-a", privateKey: identity.privateKey });
  let failOnce = true;
  const received = [];
  const server = await createOtiPeerServer({
    host: "127.0.0.1",
    port: 0,
    key: serverKey,
    cert: serverCert,
    ca,
    allowedPeerFingerprints: new Set([clientFingerprint]),
    trustedKeys: new Map([[envelope.keyId, identity.publicKey]]),
    invitationGate: { networkId: "oti-test", trustedIssuers: new Map([["test-root", issuer.publicKey]]), store: { async consume(nonce) { if (usedNonces.has(nonce)) return false; usedNonces.add(nonce); return true; } }, resolvePeerId: async () => "stl-peer-client", requestApproval: async () => true },
    onMessage: async message => {
      if (failOnce) { failOnce = false; throw new Error("temporary application failure"); }
      received.push(message.payload.toString());
    }
  });
  t.after(() => server.close());

  const send = () => sendOtiPeerEnvelope({
    host: "127.0.0.1",
    port: server.address.port,
    key: clientKey,
    cert: clientCert,
    ca,
    expectedPeerFingerprint: serverFingerprint,
    invitation: makeInvitation(),
    envelope
  });

  await assert.rejects(() => send(), /closed|hang up|reset/i);
  const accepted = await send();
  assert.equal(accepted.accepted, true);
  assert.deepEqual(received, ["authenticated OTI peer payload"]);
  await assert.rejects(() => send(), /replay/i);
});
