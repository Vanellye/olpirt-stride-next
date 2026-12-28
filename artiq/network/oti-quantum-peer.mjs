import tls from "node:tls";
import { X509Certificate } from "node:crypto";
import { authorizeInvitedPeer } from "./og-invitation-gate.mjs";
import { encodePeerFrame, PeerFrameDecoder } from "./oti-peer.mjs";
import { createOtiQuantumInitiator, acceptOtiQuantumOffer } from "./oti-quantum-channel.mjs";

const normalize = value => String(value || "").replaceAll(":", "").toLowerCase();
const fail = message => new Error("OTI-QRC peer: " + message);

/**
 * Mutual-TLS 1.3 carrier plus ML-KEM-768/X25519 key establishment and
 * ML-DSA-65 peer authentication. Both certificate pins and application
 * identity trust must be provisioned out of band.
 */
export async function createOtiQuantumPeerServer({
  host = "127.0.0.1", port = 0, key, cert, ca,
  allowedPeerFingerprints, identity, trustedInitiators, invitationGate, onMessage = async () => {},
  maxFrameBytes = 1024 * 1024
} = {}) {
  if (!key || !cert || !ca) throw new TypeError("Mutual TLS credentials and CA are required");
  if (!(allowedPeerFingerprints instanceof Set) || !allowedPeerFingerprints.size) throw new TypeError("Explicit peer certificate pins are required");
  if (!(trustedInitiators instanceof Map)) throw new TypeError("Trusted ML-DSA initiator map is required");
  if (invitationGate && (!invitationGate.networkId || !(invitationGate.trustedIssuers instanceof Map) || typeof invitationGate.store?.consume !== "function" || typeof invitationGate.resolvePeerId !== "function" || typeof invitationGate.requestApproval !== "function")) throw new TypeError("Invitation gate requires networkId, trustedIssuers, atomic store and resolvePeerId");
  if (typeof onMessage !== "function") throw new TypeError("onMessage callback is required");
  const pins = new Set([...allowedPeerFingerprints].map(normalize));
  const seenOffers = new Map();
  const server = tls.createServer({
    key, cert, ca, requestCert: true, rejectUnauthorized: true,
    minVersion: "TLSv1.3", maxVersion: "TLSv1.3"
  }, socket => {
    socket.setNoDelay(true);
    let session = null;
    let peerId = null;
    let admitted = !invitationGate;
    let chain = Promise.resolve();
    const decoder = new PeerFrameDecoder({ maxFrameBytes });

    try {
      const certificate = socket.getPeerCertificate(true);
      const pin = certificate?.raw ? normalize(new X509Certificate(certificate.raw).fingerprint256) : "";
      if (!socket.authorized || !pins.has(pin)) { socket.destroy(); return; }
    } catch { socket.destroy(); return; }

    socket.on("data", chunk => {
      let frames;
      try { frames = decoder.push(chunk); }
      catch { socket.destroy(); return; }
      for (const incoming of frames) {
        chain = chain.then(async () => {
          if (!admitted) {
            if (incoming?.type !== "invitation") throw fail("invitation required before quantum handshake");
            const peerId = await invitationGate.resolvePeerId(Object.freeze({ fingerprint: pin, certificate: socket.getPeerCertificate(true) }));
            const admission = await authorizeInvitedPeer({ invitation: incoming.invitation, trustedIssuers: invitationGate.trustedIssuers, store: invitationGate.store, networkId: invitationGate.networkId, peerId, peerCertificateFingerprint: pin, tlsAuthorized: socket.authorized === true, requestApproval: invitationGate.requestApproval });
            if (!admission.allowed) throw fail("invitation admission denied: " + admission.reason);
            admitted = true;
            socket.write(encodePeerFrame({ type: "invitation-accepted", networkId: admission.networkId, peerId: admission.peerId, role: admission.role }, maxFrameBytes));
            return;
          }
          if (!session) {
            if (incoming?.type !== "qrc-offer") throw fail("expected signed quantum-resilient handshake offer");
            const now = Date.now();
            for (const [id, expiry] of seenOffers) if (expiry <= now) seenOffers.delete(id);
            const replayId = String(incoming.offer?.initiatorKeyId || "") + ":" + String(incoming.offer?.nonceHex || "");
            if (!incoming.offer?.nonceHex || seenOffers.has(replayId) || seenOffers.size >= 100_000) throw fail("replayed handshake offer or replay ledger capacity reached");
            const accepted = await acceptOtiQuantumOffer(incoming.offer, { identity, trustedInitiators });
            seenOffers.set(replayId, now + 120_000);
            session = accepted.session;
            peerId = incoming.offer.initiatorId;
            socket.write(encodePeerFrame({ type: "qrc-response", response: accepted.response }, maxFrameBytes));
            return;
          }
          if (incoming?.type !== "qrc-data" || !incoming.frame) throw fail("unsupported post-handshake frame");
          const plaintext = await session.open(incoming.frame);
          const aad = Buffer.from(incoming.frame.aadHex, "hex");
          await onMessage(plaintext, Object.freeze({ peerId, sequence: incoming.frame.sequence, aad }));
          const ack = await session.seal(Buffer.from(JSON.stringify({ type: "ack", sequence: incoming.frame.sequence })));
          socket.write(encodePeerFrame({ type: "qrc-ack", frame: ack }, maxFrameBytes));
        }).catch(() => socket.destroy());
      }
    });
    socket.once("close", () => session?.close());
    socket.once("error", () => session?.close());
  });

  await new Promise((resolve, reject) => {
    const onError = error => { server.off("listening", onListening); reject(error); };
    const onListening = () => { server.off("error", onError); resolve(); };
    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(port, host);
  });
  return Object.freeze({
    address: server.address(),
    close: () => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  });
}

/** Connect to one explicitly named peer and return an acknowledged send channel. */
export function connectOtiQuantumPeer({
  host, port, key, cert, ca, expectedPeerFingerprint, invitation,
  identity, trustedResponders, timeoutMs = 8000,
  maxFrameBytes = 1024 * 1024
} = {}) {
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) return Promise.reject(new TypeError("Explicit peer host and port are required"));
  if (!key || !cert || !ca || !expectedPeerFingerprint) return Promise.reject(new TypeError("Mutual TLS credentials and expected peer pin are required"));
  if (!(trustedResponders instanceof Map)) return Promise.reject(new TypeError("Trusted ML-DSA responder map is required"));

  return new Promise((resolve, reject) => {
    const socket = tls.connect({
      host, port, key, cert, ca, rejectUnauthorized: true,
      minVersion: "TLSv1.3", maxVersion: "TLSv1.3"
    });
    socket.setNoDelay(true);
    const decoder = new PeerFrameDecoder({ maxFrameBytes });
    const pending = new Map();
    let session = null;
    let handshake = null;
    let connected = false;
    let closed = false;
    let remotePeerId = null;
    let sendChain = Promise.resolve();
    let receiveChain = Promise.resolve();
    let timer;

    const rejectPending = error => {
      for (const entry of pending.values()) { clearTimeout(entry.timer); entry.reject(error); }
      pending.clear();
    };
    const shutdown = error => {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      session?.close();
      rejectPending(error || fail("connection closed"));
      socket.destroy();
    };

    socket.once("secureConnect", async () => {
      try {
        const certificate = socket.getPeerCertificate(true);
        const pin = certificate?.raw ? normalize(new X509Certificate(certificate.raw).fingerprint256) : "";
        if (!socket.authorized || pin !== normalize(expectedPeerFingerprint)) throw fail("server certificate pin mismatch");
        handshake = createOtiQuantumInitiator({ identity, trustedResponders });
        if (invitation) socket.write(encodePeerFrame({ type: "invitation", invitation }, maxFrameBytes));
        else socket.write(encodePeerFrame({ type: "qrc-offer", offer: handshake.offer }, maxFrameBytes));
      } catch (error) {
        if (!connected) reject(error);
        shutdown(error);
      }
    });

    socket.on("data", chunk => {
      let frames;
      try { frames = decoder.push(chunk); }
      catch (error) { if (!connected) reject(error); shutdown(error); return; }
      for (const incoming of frames) {
        if (!session && incoming?.type === "invitation-accepted" && invitation) {
          socket.write(encodePeerFrame({ type: "qrc-offer", offer: handshake.offer }, maxFrameBytes));
          continue;
        }
        if (!session && incoming?.type === "qrc-response") {
          (async () => {
            session = await handshake.complete(incoming.response);
            connected = true;
            remotePeerId = incoming.response.responderId;
            clearTimeout(timer);
            resolve(Object.freeze({
              peerId: incoming.response.responderId,
              suite: session.suite,
              session,
              send: (payload, { aad = Buffer.alloc(0), timeout = timeoutMs } = {}) => {
                if (closed || !session) return Promise.reject(fail("channel is closed"));
                let resolveAck;
                let rejectAck;
                const acknowledged = new Promise((res, rej) => { resolveAck = res; rejectAck = rej; });
                sendChain = sendChain.catch(() => {}).then(async () => {
                  if (closed || !session) throw fail("channel is closed");
                  const frame = await session.seal(payload, aad);
                  const sendTimer = setTimeout(() => {
                    pending.delete(frame.sequence);
                    rejectAck(fail("acknowledgement timed out"));
                  }, timeout);
                  pending.set(frame.sequence, { resolve: resolveAck, reject: rejectAck, timer: sendTimer });
                  socket.write(encodePeerFrame({ type: "qrc-data", frame }, maxFrameBytes));
                }).catch(rejectAck);
                return acknowledged;
              },
              close: () => shutdown()
            }));
          })().catch(error => { if (!connected) reject(error); shutdown(error); });
          continue;
        }
        if (session && incoming?.type === "qrc-ack" && incoming.frame) {
          receiveChain = receiveChain.then(async () => {
            const plain = await session.open(incoming.frame);
            const message = JSON.parse(plain.toString("utf8"));
            if (message?.type !== "ack" || typeof message.sequence !== "string") throw fail("invalid authenticated acknowledgement");
            const entry = pending.get(message.sequence);
            if (!entry) throw fail("unexpected acknowledgement sequence");
            pending.delete(message.sequence);
            clearTimeout(entry.timer);
            entry.resolve(Object.freeze({ accepted: true, sequence: message.sequence, peerId: remotePeerId }));
          }).catch(shutdown);
        } else if (!session) {
          const error = fail("unexpected handshake response");
          if (!connected) reject(error);
          shutdown(error);
        }
      }
    });

    socket.once("error", error => { if (!connected) reject(error); shutdown(error); });
    socket.once("close", () => { if (!closed) shutdown(fail("peer closed the connection")); });
    timer = setTimeout(() => {
      const error = fail("handshake timed out");
      if (!connected) reject(error);
      shutdown(error);
    }, timeoutMs);
  });
}
