import { createHash, randomUUID } from "node:crypto";

/**
 * OTI transient link fabric.
 * A link is a time-bounded opportunity, not a permanent upstream assumption.
 * The fabric schedules only explicitly authorized, currently live adapters.
 */
export class TransientFabric {
  #adapters = new Map();
  #leases = new Map();

  register(adapter) {
    if (!adapter?.id || typeof adapter.open !== "function") throw new TypeError("Adapter requires id and open()");
    if (this.#adapters.has(adapter.id)) throw new Error("Duplicate adapter: " + adapter.id);
    this.#adapters.set(adapter.id, adapter);
  }

  async refresh(now = Date.now()) {
    const discovered = [];
    for (const adapter of this.#adapters.values()) {
      let offers = [];
      try { offers = await adapter.discover(); } catch { continue; }
      for (const offer of offers || []) {
        if (!offer.id || !Number.isFinite(offer.expiresAt) || offer.expiresAt <= now) continue;
        const lease = Object.freeze({
          id: offer.id,
          adapterId: adapter.id,
          expiresAt: offer.expiresAt,
          authorized: offer.authorized === true,
          upstream: offer.upstream === true,
          capacityBps: Math.max(0, Number(offer.capacityBps) || 0),
          latencyMs: Math.max(0, Number(offer.latencyMs) || 0),
          cost: Math.max(0, Number(offer.cost) || 0),
          reliability: Math.min(1, Math.max(0, Number(offer.reliability) || 0)),
          medium: String(offer.medium || "unknown"),
          metadata: offer.metadata || {}
        });
        this.#leases.set(lease.id, lease);
        discovered.push(lease);
      }
    }
    for (const [id, lease] of this.#leases) if (lease.expiresAt <= now) this.#leases.delete(id);
    return Object.freeze(discovered);
  }

  snapshot(now = Date.now()) {
    const leases = [...this.#leases.values()].filter(x => x.expiresAt > now);
    return Object.freeze({
      leases,
      authorizedUpstreams: leases.filter(x => x.authorized && x.upstream).length,
      transientOnly: leases.every(x => !x.upstream || !x.authorized)
    });
  }

  rank(now = Date.now()) {
    return this.snapshot(now).leases.map(lease => ({
      ...lease,
      eligible: lease.authorized && lease.upstream && lease.expiresAt > now,
      score: lease.latencyMs + lease.cost * 100 - lease.reliability * 1000 - Math.log2(1 + lease.capacityBps) * 3
    })).sort((a, b) => a.score - b.score);
  }

  async open(leaseId, now = Date.now()) {
    const lease = this.#leases.get(leaseId);
    if (!lease || lease.expiresAt <= now) throw new Error("Transient lease missing or expired");
    if (!lease.authorized) throw new Error("Transient lease is not explicitly authorized");
    const adapter = this.#adapters.get(lease.adapterId);
    if (!adapter) throw new Error("Transport adapter unavailable");
    return adapter.open(lease);
  }
}

/** Test fixture only. Never represents a real radio, provider, or internet route. */
export class VirtualContactAdapter {
  constructor(id, offers = []) { this.id = id; this.offers = offers; }
  async discover() { return this.offers.map(x => ({ ...x })); }
  async open(lease) { return Object.freeze({ simulated: true, leaseId: lease.id, close() {} }); }
}

export function digestPayload(payload) {
  const bytes = Buffer.isBuffer(payload) ? payload : Buffer.from(payload);
  return createHash("sha256").update(bytes).digest("hex");
}
