import { randomUUID } from "node:crypto";
import { digestPayload } from "./oti-fabric.mjs";

/**
 * Bounded delay-tolerant queue. Memory-backed by default; production must
 * inject a durable encrypted store and enforce per-subscriber quotas.
 */
export class DelayTolerantQueue {
  #items = new Map();
  constructor({ maxBytes = 16 * 1024 * 1024, maxItemBytes = 1024 * 1024, clock = () => Date.now() } = {}) {
    this.maxBytes = maxBytes;
    this.maxItemBytes = maxItemBytes;
    this.clock = clock;
  }

  enqueue({ payload, destination, ttlMs = 60_000, contentType = "application/octet-stream", id } = {}) {
    if (payload === undefined || !destination) throw new TypeError("Payload and destination are required");
    const bytes = Buffer.isBuffer(payload) ? Buffer.from(payload) : Buffer.from(payload);
    if (!bytes.length || bytes.length > this.maxItemBytes) throw new RangeError("Payload size outside queue policy");
    if (!Number.isFinite(ttlMs) || ttlMs <= 0) throw new RangeError("TTL must be positive");
    this.#expire();
    const used = this.bytesUsed();
    if (used + bytes.length > this.maxBytes) throw new Error("Queue capacity reached");
    const digest = digestPayload(bytes);
    const itemId = id || digest;
    if (this.#items.has(itemId)) return this.#items.get(itemId).receipt;
    const item = {
      id: itemId,
      destination: String(destination),
      payload: bytes,
      digest,
      contentType,
      createdAt: this.clock(),
      expiresAt: this.clock() + ttlMs,
      attempts: 0,
      state: "queued"
    };
    item.receipt = Object.freeze({ id: item.id, digest, bytes: bytes.length, expiresAt: item.expiresAt });
    this.#items.set(itemId, item);
    return item.receipt;
  }

  lease(limit = 16) {
    this.#expire();
    const selected = [...this.#items.values()].filter(x => x.state === "queued").slice(0, limit);
    for (const item of selected) { item.state = "in-flight"; item.attempts++; }
    return selected.map(({ payload, ...item }) => Object.freeze({ ...item, payload: Buffer.from(payload) }));
  }

  acknowledge(id, digest) {
    const item = this.#items.get(id);
    if (!item || item.digest !== digest || item.state !== "in-flight") return false;
    this.#items.delete(id);
    return true;
  }

  retry(id) {
    const item = this.#items.get(id);
    if (!item || item.state !== "in-flight" || item.expiresAt <= this.clock()) return false;
    item.state = "queued";
    return true;
  }

  bytesUsed() { return [...this.#items.values()].reduce((sum, item) => sum + item.payload.length, 0); }
  stats() {
    this.#expire();
    const items = [...this.#items.values()];
    return Object.freeze({
      count: items.length,
      bytes: this.bytesUsed(),
      queued: items.filter(x => x.state === "queued").length,
      inFlight: items.filter(x => x.state === "in-flight").length
    });
  }

  #expire() {
    const now = this.clock();
    for (const [id, item] of this.#items) if (item.expiresAt <= now) this.#items.delete(id);
  }
}
