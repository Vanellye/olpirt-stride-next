import { isOtiQuantumSession } from "./oti-quantum-channel.mjs";

/**
 * OTI adaptive path director.
 * It selects only explicitly authorized, live, policy-compatible paths.
 * Metrics are advisory estimates, not guarantees of throughput or reachability.
 */
export class OtiPathDirector {
  #paths = new Map();
  #cursor = 0;

  constructor({ requireHybridPostQuantum = true, alpha = 0.25, maxPaths = 64 } = {}) {
    if (!(alpha > 0 && alpha <= 1)) throw new RangeError("EWMA alpha must be in (0,1]");
    this.requireHybridPostQuantum = Boolean(requireHybridPostQuantum);
    this.alpha = alpha;
    this.maxPaths = maxPaths;
  }

  register(path) {
    if (!path?.id || typeof path.id !== "string") throw new TypeError("Path id is required");
    if (this.#paths.size >= this.maxPaths && !this.#paths.has(path.id)) throw new RangeError("Path registry capacity reached");
    const normalized = {
      id: path.id,
      state: path.state || "unknown",
      authorized: path.authorized === true,
      session: path.session || null,
      security: isOtiQuantumSession(path.session) ? "hybrid-pq" : (path.security === "classical" ? "classical" : "unverified"),
      capacityMbps: Number.isFinite(path.capacityMbps) && path.capacityMbps > 0 ? path.capacityMbps : 1,
      rttMs: Number.isFinite(path.rttMs) && path.rttMs >= 0 ? path.rttMs : 250,
      loss: Number.isFinite(path.loss) ? Math.min(1, Math.max(0, path.loss)) : 0.02,
      costPerGb: Number.isFinite(path.costPerGb) && path.costPerGb >= 0 ? path.costPerGb : 0,
      inFlightBytes: 0,
      maxInFlightBytes: Number.isFinite(path.maxInFlightBytes) && path.maxInFlightBytes > 0 ? path.maxInFlightBytes : 4 * 1024 * 1024,
      lastSeen: Number.isFinite(path.lastSeen) ? path.lastSeen : Date.now(),
      ewmaRttMs: Number.isFinite(path.rttMs) && path.rttMs >= 0 ? path.rttMs : 250,
      ewmaLoss: Number.isFinite(path.loss) ? Math.min(1, Math.max(0, path.loss)) : 0.02,
      deliveredBytes: 0
    };
    this.#paths.set(path.id, normalized);
    return this.snapshot(path.id);
  }

  remove(id) { return this.#paths.delete(id); }

  update(id, patch = {}) {
    const path = this.#paths.get(id);
    if (!path) throw new Error("Unknown OTI path");
    if ("authorized" in patch) path.authorized = patch.authorized === true;
    if ("state" in patch) path.state = String(patch.state);
    if ("session" in patch) { path.session = patch.session; path.security = isOtiQuantumSession(path.session) ? "hybrid-pq" : "unverified"; }
    if ("security" in patch && patch.security === "hybrid-pq" && !isOtiQuantumSession(path.session)) throw new Error("Hybrid-PQ route status requires a live OTI-QRC session attestation");
    if ("security" in patch && patch.security !== "hybrid-pq") path.security = String(patch.security);
    if ("capacityMbps" in patch && Number.isFinite(patch.capacityMbps) && patch.capacityMbps > 0) path.capacityMbps = patch.capacityMbps;
    if ("costPerGb" in patch && Number.isFinite(patch.costPerGb) && patch.costPerGb >= 0) path.costPerGb = patch.costPerGb;
    if ("maxInFlightBytes" in patch && Number.isFinite(patch.maxInFlightBytes) && patch.maxInFlightBytes > 0) path.maxInFlightBytes = patch.maxInFlightBytes;
    if ("lastSeen" in patch && Number.isFinite(patch.lastSeen)) path.lastSeen = patch.lastSeen;
    return this.snapshot(id);
  }

  observe(id, { rttMs, loss, deliveredBytes = 0, inFlightBytes } = {}) {
    const path = this.#paths.get(id);
    if (!path) throw new Error("Unknown OTI path");
    const a = this.alpha;
    if (Number.isFinite(rttMs) && rttMs >= 0) path.ewmaRttMs = a * rttMs + (1 - a) * path.ewmaRttMs;
    if (Number.isFinite(loss)) path.ewmaLoss = a * Math.min(1, Math.max(0, loss)) + (1 - a) * path.ewmaLoss;
    if (Number.isFinite(inFlightBytes) && inFlightBytes >= 0) path.inFlightBytes = inFlightBytes;
    if (Number.isFinite(deliveredBytes) && deliveredBytes > 0) path.deliveredBytes += deliveredBytes;
    path.lastSeen = Date.now();
    return this.snapshot(id);
  }

  #eligible(path, now, staleAfterMs) {
    return path.state === "connected" &&
      path.authorized === true &&
      (!this.requireHybridPostQuantum || (path.security === "hybrid-pq" && isOtiQuantumSession(path.session))) &&
      now - path.lastSeen <= staleAfterMs &&
      path.inFlightBytes < path.maxInFlightBytes;
  }

  #score(path) {
    const congestion = path.inFlightBytes / path.maxInFlightBytes;
    const estimatedGoodput = path.capacityMbps * (1 - path.ewmaLoss) * Math.max(0.05, 1 - congestion);
    const latencyPenalty = 1 + path.ewmaRttMs / 100;
    const costPenalty = 1 + path.costPerGb;
    return estimatedGoodput / (latencyPenalty * costPenalty);
  }

  rank({ now = Date.now(), staleAfterMs = 15_000 } = {}) {
    return [...this.#paths.values()].map(path => {
      const eligible = this.#eligible(path, now, staleAfterMs);
      return Object.freeze({
        id: path.id, eligible, security: path.security,
        score: eligible ? this.#score(path) : 0,
        estimatedGoodputMbps: eligible ? path.capacityMbps * (1 - path.ewmaLoss) : 0,
        rttMs: path.ewmaRttMs, loss: path.ewmaLoss,
        congestion: path.inFlightBytes / path.maxInFlightBytes
      });
    }).sort((a, b) => b.score - a.score);
  }

  plan({ bytes, flow = "interactive", now = Date.now(), staleAfterMs = 15_000 } = {}) {
    if (!Number.isSafeInteger(bytes) || bytes < 1) throw new RangeError("A positive safe-integer payload size is required");
    const ranked = this.rank({ now, staleAfterMs }).filter(x => x.eligible && this.#paths.get(x.id).maxInFlightBytes - this.#paths.get(x.id).inFlightBytes >= bytes);
    if (!ranked.length) return Object.freeze({ selected: null, reason: this.requireHybridPostQuantum ? "no-authorized-hybrid-pq-path" : "no-authorized-live-path", ranked });
    // Interactive flows favor low RTT; bulk flows favor estimated goodput.
    const candidates = ranked.map(path => ({
      ...path,
      policyScore: path.score * (flow === "interactive" ? 1 / (1 + path.rttMs / 50) : 1)
    })).sort((a, b) => b.policyScore - a.policyScore);
    const selected = candidates[0];
    const state = this.#paths.get(selected.id);
    state.inFlightBytes += bytes;
    return Object.freeze({
      selected: selected.id,
      security: selected.security,
      estimatedGoodputMbps: selected.estimatedGoodputMbps,
      estimatedRttMs: selected.rttMs,
      reservedBytes: bytes,
      ranked: candidates
    });
  }

  planBatch(items, { concurrency = 4, flow = "bulk", now = Date.now() } = {}) {
    if (!Array.isArray(items) || items.length > 4096) throw new RangeError("Batch must contain at most 4096 items");
    if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 64) throw new RangeError("Concurrency must be 1..64");
    const ranked = this.rank({ now }).filter(x => x.eligible);
    if (!ranked.length) return Object.freeze({ assignments: [], reason: this.requireHybridPostQuantum ? "no-authorized-hybrid-pq-path" : "no-authorized-live-path" });
    const remaining = new Map(ranked.map(path => {
      const state = this.#paths.get(path.id);
      return [path.id, state.maxInFlightBytes - state.inFlightBytes];
    }));
    const assignments = [];
    const deficits = new Map();
    for (let index = 0; index < items.length; index++) {
      const size = Number.isSafeInteger(items[index]?.bytes) && items[index].bytes > 0 ? items[index].bytes : 1;
      const candidates = ranked.filter(path => remaining.get(path.id) >= size);
      if (!candidates.length) break;
      const weights = candidates.map(path => Math.max(0.001, path.score) * Math.max(0.05, remaining.get(path.id) / this.#paths.get(path.id).maxInFlightBytes));
      const total = weights.reduce((a, b) => a + b, 0);
      for (let i = 0; i < candidates.length; i++) deficits.set(candidates[i].id, (deficits.get(candidates[i].id) || 0) + weights[i]);
      let chosen = candidates[0];
      for (const candidate of candidates) {
        if ((deficits.get(candidate.id) || 0) > (deficits.get(chosen.id) || 0)) chosen = candidate;
      }
      deficits.set(chosen.id, (deficits.get(chosen.id) || 0) - total);
      remaining.set(chosen.id, remaining.get(chosen.id) - size);
      this.#paths.get(chosen.id).inFlightBytes += size;
      assignments.push(Object.freeze({ index, pathId: chosen.id, bytes: size, security: chosen.security, lane: index % concurrency }));
    }
    this.#cursor = (this.#cursor + items.length) % 10000;
    return Object.freeze({ assignments, unassigned: items.length - assignments.length, concurrency, pathsUsed: [...new Set(assignments.map(x => x.pathId))] });
  }

  release(id, bytes) {
    const path = this.#paths.get(id);
    if (!path || !Number.isSafeInteger(bytes) || bytes < 1) return false;
    path.inFlightBytes = Math.max(0, path.inFlightBytes - bytes);
    return true;
  }

  snapshot(id) {
    const p = this.#paths.get(id);
    if (!p) return null;
    return Object.freeze({ id: p.id, state: p.state, authorized: p.authorized, security: isOtiQuantumSession(p.session) ? "hybrid-pq" : p.security, capacityMbps: p.capacityMbps, rttMs: p.ewmaRttMs, loss: p.ewmaLoss, inFlightBytes: p.inFlightBytes, maxInFlightBytes: p.maxInFlightBytes, lastSeen: p.lastSeen });
  }
}
