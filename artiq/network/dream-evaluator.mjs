const clamp = value => Math.max(0, Math.min(1, value));
const ratio = (a, b) => b > 0 ? clamp(a / b) : 0;
const metricKeys = ["gateCoverage", "verifiedArtifacts", "independentTests", "unresolvedCritical", "regressions"];
function validate(snapshot) {
  if (!snapshot || typeof snapshot !== "object" || typeof snapshot.id !== "string" || !snapshot.id.trim()) throw new TypeError("Snapshot id is required");
  for (const key of metricKeys) if (!Number.isSafeInteger(snapshot[key]) || snapshot[key] < 0) throw new TypeError("Snapshot metric must be a non-negative integer: " + key);
  if (!Number.isSafeInteger(snapshot.gateTotal) || snapshot.gateTotal < 1 || snapshot.gateCoverage > snapshot.gateTotal) throw new TypeError("gateCoverage must be within gateTotal");
  return snapshot;
}
function score(s) {
  const gates = ratio(s.gateCoverage, s.gateTotal);
  const artifacts = clamp(s.verifiedArtifacts / 20);
  const tests = clamp(s.independentTests / 50);
  const risk = 1 / (1 + s.unresolvedCritical * 0.25);
  const regressions = 1 / (1 + s.regressions * 0.5);
  return Math.round((gates * 30 + artifacts * 15 + tests * 20 + risk * 20 + regressions * 15) * 100) / 100;
}

/** Compare evidence snapshots. A falling score is reported honestly; no metric is smoothed to fake ascension. */
export function evaluateDream(snapshots = []) {
  if (!Array.isArray(snapshots) || !snapshots.length) throw new TypeError("At least one evidence snapshot is required");
  const ordered = snapshots.map(validate);
  const seen = new Set();
  for (const item of ordered) { if (seen.has(item.id)) throw new TypeError("Snapshot ids must be unique"); seen.add(item.id); }
  const points = ordered.map((item, index) => {
    const value = score(item), previous = index ? ordered[index - 1] : null;
    const priorScore = previous ? score(previous) : null;
    const regressions = previous ? {
      gateCoverage: item.gateCoverage < previous.gateCoverage,
      verifiedArtifacts: item.verifiedArtifacts < previous.verifiedArtifacts,
      independentTests: item.independentTests < previous.independentTests,
      unresolvedCritical: item.unresolvedCritical > previous.unresolvedCritical,
      regressions: item.regressions > previous.regressions
    } : {};
    const regressed = Object.values(regressions).some(Boolean);
    return Object.freeze({ id: item.id, score: value, delta: priorScore === null ? 0 : Math.round((value - priorScore) * 100) / 100, direction: !previous ? "baseline" : regressed ? "regression-detected" : value > priorScore ? "ascending" : value < priorScore ? "declining" : "steady", regressions: Object.freeze(regressions), metrics: Object.freeze({ ...item }) });
  });
  const edges = points.slice(1).map((point, index) => Object.freeze({ from: points[index].id, to: point.id, delta: point.delta, direction: point.direction }));
  return Object.freeze({
    schema: "7og-dream-evaluation/v1",
    scoring: Object.freeze({ gateCoverage: 30, verifiedArtifacts: 15, independentTests: 20, unresolvedCritical: 20, regressions: 15, scale: "0-100", note: "Evidence-weighted trend indicator, not a truth, quality, or readiness certificate." }),
    points: Object.freeze(points),
    graph: Object.freeze({ nodes: Object.freeze(points.map(({ id, score: value, direction }) => Object.freeze({ id, score: value, direction }))), edges: Object.freeze(edges) }),
    current: points.at(-1),
    trend: points.length < 2 ? "baseline-only" : points.at(-1).score > points[0].score ? "net-ascending" : points.at(-1).score < points[0].score ? "net-declining" : "net-steady",
    promotionAdvice: points.at(-1).direction === "regression-detected" || points.at(-1).direction === "declining" ? "HOLD_PROMOTION_INVESTIGATE_REGRESSION" : points.at(-1).metrics.unresolvedCritical > 0 ? "HOLD_PROMOTION_RESOLVE_CRITICAL_UNKNOWNs" : "ELIGIBLE_FOR_HUMAN_REVIEW",
    invariant: "Never fabricate monotonic progress; retain every measured rise, plateau, and decline."
  });
}
