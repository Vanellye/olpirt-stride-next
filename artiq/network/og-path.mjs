const finite = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;

export class PathEngine {
  constructor({ latencyWeight = 1, lossWeight = 4, costWeight = 2, priorityWeight = 1 } = {}) {
    this.weights = { latencyWeight, lossWeight, costWeight, priorityWeight };
  }

  evaluate(links) {
    return (links || []).map(link => {
      const eligible = link.state === "connected" &&
        link.authorized !== false &&
        link.internet === true &&
        link.available !== false;
      const latency = Math.max(0, finite(link.latencyMs, 1000));
      const loss = Math.max(0, finite(link.lossPercent, 100));
      const cost = Math.max(0, finite(link.costPerGb, 0));
      const priority = finite(link.priority, 0);
      const score = latency * this.weights.latencyWeight +
        loss * this.weights.lossWeight +
        cost * this.weights.costWeight -
        priority * this.weights.priorityWeight;
      return Object.freeze({ id: link.id, eligible, score, latencyMs: latency, lossPercent: loss, costPerGb: cost, reason: eligible ? "eligible" : this.#reason(link) });
    }).sort((a, b) => a.score - b.score);
  }

  select(links) {
    const ranked = this.evaluate(links);
    const selected = ranked.find(item => item.eligible) || null;
    return Object.freeze({
      selected,
      ranked,
      mode: selected ? "upstream-candidate" : "offline-or-no-authorized-upstream"
    });
  }

  #reason(link) {
    if (link.authorized === false) return "not-authorized";
    if (link.state !== "connected") return "not-connected";
    if (link.internet !== true) return "not-declared-internet-uplink";
    if (link.available === false) return "unavailable";
    return "ineligible";
  }
}
