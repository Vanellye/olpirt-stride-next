import { ReplayGuard, verifyEnvelope } from "./oti-envelope.mjs";
import { DelayTolerantQueue } from "./oti-dtn.mjs";

/**
 * Signed, delay-tolerant message boundary.
 * Outbound messages are signed before queueing; inbound messages are verified
 * against operator-enrolled Ed25519 keys before application code receives them.
 * Queue and replay state are memory-backed in this prototype.
 */
export class SecureDelayTolerantChannel {
  constructor({ trustedKeys, queue = new DelayTolerantQueue(), replayGuard = new ReplayGuard(), clock = () => Date.now() } = {}) {
    if (!(trustedKeys instanceof Map)) throw new TypeError("Operator-enrolled trustedKeys Map is required");
    this.trustedKeys = trustedKeys;
    this.queue = queue;
    this.replayGuard = replayGuard;
    this.clock = clock;
  }

  enqueueSigned({ payload, senderId, privateKey, destination, ttlMs = 300_000, contentType = "application/octet-stream" } = {}) {
    if (!destination) throw new TypeError("A destination is required");
    const now = this.clock();
    const envelope = createSigned({ payload, senderId, privateKey, ttlMs, contentType, now });
    const encoded = Buffer.from(JSON.stringify(envelope));
    const receipt = this.queue.enqueue({ payload: encoded, destination, ttlMs, contentType: "application/oti-envelope+json" });
    return Object.freeze({ ...receipt, senderId, messageId: envelope.messageId, keyId: envelope.keyId });
  }

  leaseVerified(limit = 16) {
    const leased = this.queue.lease(limit);
    return leased.map(item => {
      let envelope;
      let verification;
      try {
        envelope = JSON.parse(item.payload.toString("utf8"));
        verification = verifyEnvelope(envelope, {
          trustedKeys: this.trustedKeys,
          now: this.clock(),
          replayGuard: this.replayGuard
        });
      } catch {
        verification = Object.freeze({ ok: false, reason: "malformed-envelope" });
      }
      return Object.freeze({
        id: item.id,
        destination: item.destination,
        digest: item.digest,
        attempts: item.attempts,
        expiresAt: item.expiresAt,
        verification,
        // The original signed envelope bytes are retained for audit/retry.
        rawEnvelope: Buffer.from(item.payload),
        acknowledge: () => verification.ok && this.queue.acknowledge(item.id, item.digest),
        retry: () => this.queue.retry(item.id)
      });
    });
  }

  stats() { return this.queue.stats(); }
}

import { createEnvelope as createSigned } from "./oti-envelope.mjs";
