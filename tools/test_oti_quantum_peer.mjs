import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { X509Certificate, generateKeyPairSync, sign, randomUUID } from "node:crypto";
import { createOtiQuantumIdentity } from "../artiq/network/oti-quantum-channel.mjs";
import { createOtiQuantumPeerServer, connectOtiQuantumPeer } from "../artiq/network/oti-quantum-peer.mjs";

const supported = Number(process.versions.node.split(".")[0]) >= 24;

test("OTI QRC peer establishes hybrid post-quantum tunnel over pinned mutual TLS and delivers ordered frames", { skip: !supported }, async t => {
  try { execFileSync("openssl", ["version"], { stdio: "ignore" }); }
  catch { t.skip("OpenSSL CLI unavailable for mutual-TLS test fixture"); return; }

  const dir = await mkdtemp(join(tmpdir(), "oti-qrc-peer-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const run = args => execFileSync("openssl", args, { cwd: dir, stdio: "ignore" });
  run(["req", "-x509", "-newkey", "rsa:2048", "-keyout", "ca.key", "-out", "ca.crt", "-nodes", "-subj", "/CN=OTI QRC Test CA", "-days", "1"]);
  run(["req", "-newkey", "rsa:2048", "-keyout", "server.key", "-out", "server.csr", "-nodes", "-subj", "/CN=localhost", "-addext", "subjectAltName=IP:127.0.0.1,DNS:localhost"]);
  run(["x509", "-req", "-in", "server.csr", "-CA", "ca.crt", "-CAkey", "ca.key", "-CAcreateserial", "-out", "server.crt", "-days", "1", "-copy_extensions", "copy"]);
  run(["req", "-newkey", "rsa:2048", "-keyout", "client.key", "-out", "client.csr", "-nodes", "-subj", "/CN=OTI QRC Test Client"]);
  run(["x509", "-req", "-in", "client.csr", "-CA", "ca.crt", "-CAkey", "ca.key", "-CAserial", "ca.srl", "-out", "client.crt", "-days", "1"]);

  const read = name => readFile(join(dir, name), "utf8");
  const [ca, serverKey, serverCert, clientKey, clientCert] = await Promise.all([
    read("ca.crt"), read("server.key"), read("server.crt"), read("client.key"), read("client.crt")
  ]);
  const serverPin = new X509Certificate(serverCert).fingerprint256;
  const clientPin = new X509Certificate(clientCert).fingerprint256;
  const issuer = generateKeyPairSync("ed25519");
  const usedNonces = new Set();
  const claims = { version: "og.invite.v1", issuer: "test-root", networkId: "qrc-test", peerId: "stl-qrc-client", certificateFingerprint: clientPin, role: "member", notBefore: Date.now() - 1000, expiresAt: Date.now() + 60_000, nonce: randomUUID() };
  const invitationBytes = Buffer.from(JSON.stringify([claims.version, claims.issuer, claims.networkId, claims.peerId, claims.certificateFingerprint.replaceAll(":", "").toLowerCase(), claims.role, claims.notBefore, claims.expiresAt, claims.nonce]));
  const invitation = { claims, signature: sign(null, invitationBytes, issuer.privateKey).toString("base64url") };
  const alice = createOtiQuantumIdentity({ id: "stl-qrc-client" });
  const bob = createOtiQuantumIdentity({ id: "stl-qrc-server" });
  const received = [];
  const server = await createOtiQuantumPeerServer({
    host: "127.0.0.1", port: 0, key: serverKey, cert: serverCert, ca,
    allowedPeerFingerprints: new Set([clientPin]),
    identity: bob,
    trustedInitiators: new Map([[alice.fingerprint, alice.publicKey]]),
    invitationGate: { networkId: "qrc-test", trustedIssuers: new Map([["test-root", issuer.publicKey]]), store: { async consume(nonce) { if (usedNonces.has(nonce)) return false; usedNonces.add(nonce); return true; } }, resolvePeerId: async () => "stl-qrc-client", requestApproval: async () => true },
    onMessage: async (payload, meta) => received.push({ payload: payload.toString(), sequence: meta.sequence, aad: meta.aad.toString() })
  });
  t.after(() => server.close());

  const client = await connectOtiQuantumPeer({
    host: "127.0.0.1", port: server.address.port,
    key: clientKey, cert: clientCert, ca, expectedPeerFingerprint: serverPin, invitation,
    identity: alice, trustedResponders: new Map([[bob.fingerprint, bob.publicKey]])
  });
  assert.equal(client.suite.includes("MLKEM768"), true);
  const results = await Promise.all([
    client.send(Buffer.from("alpha"), { aad: Buffer.from("route-a") }),
    client.send(Buffer.from("beta"), { aad: Buffer.from("route-b") }),
    client.send(Buffer.from("gamma"), { aad: Buffer.from("route-c") })
  ]);
  assert.deepEqual(results.map(x => x.accepted), [true, true, true]);
  assert.deepEqual(received.map(x => x.payload), ["alpha", "beta", "gamma"]);
  assert.deepEqual(received.map(x => x.sequence), ["1", "2", "3"]);
  assert.deepEqual(received.map(x => x.aad), ["route-a", "route-b", "route-c"]);
  client.close();
});
