import { createHash } from "node:crypto";

function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  }
  return JSON.stringify(value);
}

function entryHash(entry) {
  const { hash, ...fields } = entry;
  return createHash("sha256").update(canonical(fields)).digest("hex");
}

export function verifyUsageChain(entries) {
  let previousHash = "GENESIS";
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];
    if (entry.sequence !== index + 1 || entry.previousHash !== previousHash) {
      return Object.freeze({ valid: false, entriesChecked: index, reason: "sequence-or-link-mismatch" });
    }
    const expected = entryHash(entry);
    if (expected !== entry.hash) {
      return Object.freeze({ valid: false, entriesChecked: index, reason: "entry-hash-mismatch" });
    }
    previousHash = entry.hash;
  }
  return Object.freeze({ valid: true, entriesChecked: entries.length, head: previousHash });
}

/**
 * Provider-linked traffic accounting. It accepts only exact session handles
 * issued by ProviderControlPlane; a caller-supplied "authenticated" boolean
 * is never accepted as proof of a session.
 *
 * This records trusted adapter observations; it is not itself a packet meter.
 */
export class UsageLedger {
  #entries = [];
  #events = new Map();
  #totals = new Map();

  constructor({ provider, clock = () => Date.now(), maxEvents = 1_000_000 } = {}) {
    if (!provider || typeof provider.getSessionContext !== "function") throw new TypeError("ProviderControlPlane is required");
    if (!Number.isInteger(maxEvents) || maxEvents < 1) throw new RangeError("maxEvents must be a positive integer");
    this.provider = provider;
    this.clock = clock;
    this.maxEvents = maxEvents;
  }

  record({ eventId, session, direction, bytes, observedAt = this.clock() } = {}) {
    if (typeof eventId !== "string" || !eventId.trim()) throw new TypeError("A unique usage eventId is required");
    const duplicate = this.#events.get(eventId);
    if (duplicate) return Object.freeze({ accepted: false, duplicate: true, entry: duplicate });
    if (this.#entries.length >= this.maxEvents) throw new Error("Usage ledger capacity reached");
    if (direction !== "upload" && direction !== "download") throw new TypeError("Direction must be upload or download");
    if (!Number.isSafeInteger(bytes) || bytes <= 0) throw new RangeError("Usage bytes must be a positive safe integer");
    if (!Number.isFinite(observedAt) || observedAt > this.clock() + 30_000) throw new RangeError("Invalid usage observation time");

    const { session: issuedSession, subscriber, plan } = this.provider.getSessionContext(session);
    if (observedAt < issuedSession.openedAt) throw new RangeError("Usage event predates its provider-issued session");
    const period = new Date(observedAt).toISOString().slice(0, 7);
    const usageKey = subscriber.id + ":" + period;
    const previous = this.#totals.get(usageKey) || 0;
    const cumulativeBytes = previous + bytes;
    if (!Number.isSafeInteger(cumulativeBytes)) throw new RangeError("Cumulative usage exceeds safe integer range");
    const quotaBytes = plan.monthlyBytes;
    const overQuota = quotaBytes > 0 && cumulativeBytes > quotaBytes;
    const fields = {
      sequence: this.#entries.length + 1,
      eventId,
      subscriberId: subscriber.id,
      sessionId: issuedSession.id,
      period,
      direction,
      bytes,
      observedAt,
      cumulativeBytes,
      quotaBytes,
      overQuota,
      previousHash: this.#entries.at(-1)?.hash || "GENESIS"
    };
    const entry = Object.freeze({ ...fields, hash: entryHash(fields) });
    this.#entries.push(entry);
    this.#events.set(eventId, entry);
    this.#totals.set(usageKey, cumulativeBytes);
    return Object.freeze({ accepted: true, duplicate: false, overQuota, entry });
  }

  canTransmit(session, at = this.clock()) {
    const { subscriber, plan } = this.provider.getSessionContext(session);
    const period = new Date(at).toISOString().slice(0, 7);
    const usedBytes = this.#totals.get(subscriber.id + ":" + period) || 0;
    const quotaBytes = plan.monthlyBytes;
    const remainingBytes = quotaBytes > 0 ? Math.max(0, quotaBytes - usedBytes) : null;
    return Object.freeze({
      allowed: quotaBytes === 0 || usedBytes < quotaBytes,
      subscriberId: subscriber.id,
      period,
      usedBytes,
      quotaBytes,
      remainingBytes
    });
  }

  usage(subscriberId, period) {
    return this.#totals.get(subscriberId + ":" + period) || 0;
  }

  snapshot() {
    return Object.freeze({
      entries: Object.freeze(this.#entries.slice()),
      eventCount: this.#entries.length,
      chain: verifyUsageChain(this.#entries)
    });
  }
}
