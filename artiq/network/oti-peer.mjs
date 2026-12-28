import tls from "node:tls";
import { X509Certificate } from "node:crypto";
import { ReplayGuard, verifyEnvelope } from "./oti-envelope.mjs";
import { authorizeInvitedPeer } from "./og-invitation-gate.mjs";

const DEFAULT_MAX_FRAME_BYTES = 1024 * 1024;
const normalizeFingerprint = value => String(value || "").replaceAll(":", "").toLowerCase();

export function encodePeerFrame(message, maxFrameBytes = DEFAULT_MAX_FRAME_BYTES) {
  const body = Buffer.from(JSON.stringify(message));
  if (!body.length || body.length > maxFrameBytes) throw new RangeError("OTI peer frame exceeds size policy");
  const frame = Buffer.allocUnsafe(4 + body.length);
  frame.writeUInt32BE(body.length, 0);
  body.copy(frame, 4);
  return frame;
}

export class PeerFrameDecoder {
  #buffer = Buffer.alloc(0);
  constructor({ maxFrameBytes = DEFAULT_MAX_FRAME_BYTES } = {}) {
    if (!Number.isInteger(maxFrameBytes) || maxFrameBytes < 1) throw new RangeError("Invalid maximum frame size");
    this.maxFrameBytes = maxFrameBytes;
  }
  push(chunk) {
    if (!Buffer.isBuffer(chunk)) chunk = Buffer.from(chunk);
    this.#buffer = this.#buffer.length ? Buffer.concat([this.#buffer, chunk]) : Buffer.from(chunk);
    if (this.#buffer.length > (this.maxFrameBytes + 4) * 4) throw new RangeError("OTI peer receive buffer exceeds policy");
    const messages = [];
    while (this.#buffer.length >= 4) {
      const length = this.#buffer.readUInt32BE(0);
      if (length < 1 || length > this.maxFrameBytes) throw new RangeError("Invalid OTI peer frame length");
      if (this.#buffer.length < length + 4) break;
      const body = this.#buffer.subarray(4, length + 4);
      messages.push(JSON.parse(body.toString("utf8")));
      this.#buffer = this.#buffer.subarray(length + 4);
    }
    return messages;
  }
  get pendingBytes() { return this.#buffer.length; }
}

/**
 * Mutual-TLS OTI peer listener. Bind to loopback by default; operators must
 * supply CA-issued credentials, an explicit peer certificate pin allowlist,
 * and a trusted Ed25519 sender-key map. No discovery or scanning is performed.
 */
export async function createOtiPeerServer({
  host = "127.0.0.1", port = 0, key, cert, ca,
  allowedPeerFingerprints, trustedKeys, invitationGate, onMessage = async () => {},
  maxFrameBytes = DEFAULT_MAX_FRAME_BYTES
} = {}) {
  if (!key || !cert || !ca) throw new TypeError("Mutual TLS key, certificate and CA are required");
  if (!(allowedPeerFingerprints instanceof Set) || allowedPeerFingerprints.size === 0) throw new TypeError("An explicit peer certificate fingerprint allowlist is required");
  if (!(trustedKeys instanceof Map)) throw new TypeError("An operator-controlled trustedKeys Map is required");
  if (invitationGate && (!invitationGate.networkId || !(invitationGate.trustedIssuers instanceof Map) || typeof invitationGate.store?.consume !== "function" || typeof invitationGate.resolvePeerId !== "function" || typeof invitationGate.requestApproval !== "function")) throw new TypeError("Invitation gate requires networkId, trustedIssuers, atomic store and resolvePeerId");
  if (typeof onMessage !== "function") throw new TypeError("onMessage must be a function");
  const pins = new Set([...allowedPeerFingerprints].map(normalizeFingerprint));
  const replayGuard = new ReplayGuard();
  const pendingIds = new Set();
  const server = tls.createServer({
    key, cert, ca, requestCert: true, rejectUnauthorized: true,
    minVersion: "TLSv1.3", maxVersion: "TLSv1.3"
  }, socket => {
    try {
      const peer = socket.getPeerCertificate(true);
      const fingerprint = peer?.raw ? normalizeFingerprint(new X509Certificate(peer.raw).fingerprint256) : "";
      if (!socket.authorized || !pins.has(fingerprint)) { socket.destroy(); return; }
    } catch { socket.destroy(); return; }

    const peerFingerprint = fingerprint;
    let admitted = !invitationGate;
    const decoder = new PeerFrameDecoder({ maxFrameBytes });
    socket.on("data", chunk => {
      let frames;
      try { frames = decoder.push(chunk); }
      catch { socket.destroy(); return; }
      if (!frames.length) return;
      socket.pause();
      Promise.resolve().then(async () => {
        for (const frame of frames) {
          if (!admitted) {
            if (frame?.type !== "invitation") throw new Error("Invitation required before application data");
            const peerId = await invitationGate.resolvePeerId(Object.freeze({ fingerprint: peerFingerprint, certificate: socket.getPeerCertificate(true) }));
            const result = await authorizeInvitedPeer({
              invitation: frame.invitation, trustedIssuers: invitationGate.trustedIssuers,
              store: invitationGate.store, networkId: invitationGate.networkId, peerId,
              peerCertificateFingerprint: peerFingerprint, tlsAuthorized: socket.authorized === true, requestApproval: invitationGate.requestApproval
            });
            if (!result.allowed) throw new Error("Invitation admission denied: " + result.reason);
            admitted = true;
            socket.write(encodePeerFrame({ type: "invitation-accepted", networkId: result.networkId, peerId: result.peerId, role: result.role }, maxFrameBytes));
            continue;
          }
          if (frame?.type !== "envelope") throw new Error("Unsupported OTI peer frame");
          const checked = verifyEnvelope(frame.envelope, { trustedKeys });
          if (!checked.ok) {
            socket.write(encodePeerFrame({ type: "reject", messageId: frame.envelope?.messageId || null, reason: checked.reason }, maxFrameBytes));
            continue;
          }
          if (replayGuard.has(checked.messageId) || pendingIds.has(checked.messageId)) {
            socket.write(encodePeerFrame({ type: "reject", messageId: checked.messageId, reason: "replay" }, maxFrameBytes));
            continue;
          }
          pendingIds.add(checked.messageId);
          try {
            await onMessage(checked);
            if (!replayGuard.accept(checked.messageId, frame.envelope.expiresAt)) throw new Error("Replay ledger commit failed");
            socket.write(encodePeerFrame({ type: "ack", messageId: checked.messageId, digest: checked.digest }, maxFrameBytes));
          } finally {
            pendingIds.delete(checked.messageId);
          }
        }
      }).catch(() => socket.destroy()).finally(() => {
        if (!socket.destroyed) socket.resume();
      });
    });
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

/** Send one signed envelope to an explicitly named mutual-TLS peer. */
export function sendOtiPeerEnvelope({
  host, port, key, cert, ca, expectedPeerFingerprint, envelope, invitation,
  timeoutMs = 5000, maxFrameBytes = DEFAULT_MAX_FRAME_BYTES
} = {}) {
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) return Promise.reject(new TypeError("Explicit peer host and valid port are required"));
  if (!key || !cert || !ca || !expectedPeerFingerprint || !envelope) return Promise.reject(new TypeError("Client credentials, peer pin and signed envelope are required"));
  return new Promise((resolve, reject) => {
    let settled = false;
    const decoder = new PeerFrameDecoder({ maxFrameBytes });
    const socket = tls.connect({
      host, port, key, cert, ca, rejectUnauthorized: true,
      minVersion: "TLSv1.3", maxVersion: "TLSv1.3"
    });
    const timer = setTimeout(() => finish(new Error("OTI peer connection timed out")), timeoutMs);
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      error ? reject(error) : resolve(value);
    };
    socket.once("secureConnect", () => {
      try {
        const peer = socket.getPeerCertificate(true);
        const fingerprint = peer?.raw ? normalizeFingerprint(new X509Certificate(peer.raw).fingerprint256) : "";
        if (!socket.authorized || fingerprint !== normalizeFingerprint(expectedPeerFingerprint)) {
          finish(new Error("OTI peer certificate trust check failed"));
          return;
        }
        if (invitation) socket.write(encodePeerFrame({ type: "invitation", invitation }, maxFrameBytes));
        else socket.write(encodePeerFrame({ type: "envelope", envelope }, maxFrameBytes));
      } catch (error) { finish(error); }
    });
    socket.on("data", chunk => {
      try {
        for (const frame of decoder.push(chunk)) {
          if (frame?.type === "invitation-accepted" && invitation) {
            socket.write(encodePeerFrame({ type: "envelope", envelope }, maxFrameBytes));
          } else if (frame?.type === "ack" && frame.messageId === envelope.messageId && frame.digest === envelope.digest) {
            finish(null, Object.freeze({ accepted: true, messageId: frame.messageId, digest: frame.digest }));
          } else if (frame?.type === "reject") {
            finish(new Error("OTI peer rejected envelope: " + String(frame.reason || "unspecified")));
          } else {
            finish(new Error("Unexpected OTI peer response"));
          }
        }
      } catch (error) { finish(error); }
    });
    socket.once("error", error => finish(error));
    socket.once("close", () => { if (!settled) finish(new Error("OTI peer closed before acknowledgement")); });
  });
}
