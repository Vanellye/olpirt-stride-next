const SIGNALS = Object.freeze({
  signature_invalid: { severity: "high", disposition: "QUARANTINE_CANDIDATE" },
  integrity_mismatch: { severity: "high", disposition: "QUARANTINE_CANDIDATE" },
  replay_detected: { severity: "medium", disposition: "HOLD" },
  policy_contradiction: { severity: "high", disposition: "HOLD" },
  privilege_boundary_crossing: { severity: "high", disposition: "QUARANTINE_CANDIDATE" },
  unexpected_destination: { severity: "medium", disposition: "HOLD" },
  parser_anomaly: { severity: "low", disposition: "REVIEW" },
  consent_mismatch: { severity: "high", disposition: "HOLD" }
});
const REQUIRED = ["eventId","observedAt","sourceId","componentId","signal","evidenceDigest","evidenceRef","policyVersion"];

const nonEmpty = v => typeof v === "string" && v.trim().length > 0;

/**
 * Backstitch is a pure evidence classifier. It never executes, decodes,
 * replays, propagates, or mutates suspicious payloads. Raw evidence must be
 * stored separately in an access-controlled evidence vault by an approved
 * collector. This module accepts only a digest and opaque evidence reference.
 */
export function classifyBackstitchEvent(event) {
  if (!event || typeof event !== "object" || Array.isArray(event)) {
    return Object.freeze({ state: "REJECTED", reason: "invalid-event" });
  }
  const unknown = Object.keys(event).filter(k => !REQUIRED.includes(k) && !["payloadLength","sourceType"].includes(k));
  if (unknown.length || REQUIRED.some(k => !nonEmpty(event[k]))) {
    return Object.freeze({ state: "REJECTED", reason: unknown.length ? "unknown-fields" : "missing-fields" });
  }
  if (!/^[a-f0-9]{64}$/i.test(event.evidenceDigest)) {
    return Object.freeze({ state: "REJECTED", reason: "invalid-evidence-digest" });
  }
  if (!/^evidence:[a-zA-Z0-9._/-]{1,180}$/.test(event.evidenceRef)) {
    return Object.freeze({ state: "REJECTED", reason: "invalid-evidence-reference" });
  }
  if (!Number.isFinite(Date.parse(event.observedAt))) {
    return Object.freeze({ state: "REJECTED", reason: "invalid-observed-time" });
  }
  const signal = SIGNALS[event.signal];
  if (!signal) {
    return Object.freeze({ state: "REVIEW", reason: "unclassified-signal", confidence: "unknown", evidenceDigest: event.evidenceDigest });
  }
  return Object.freeze({
    schema: "backstitch-event/v1",
    state: signal.disposition,
    severity: signal.severity,
    confidence: "observed-signal-not-attribution",
    eventId: event.eventId,
    observedAt: event.observedAt,
    sourceId: event.sourceId,
    componentId: event.componentId,
    signal: event.signal,
    evidenceDigest: event.evidenceDigest.toLowerCase(),
    evidenceRef: event.evidenceRef,
    policyVersion: event.policyVersion,
    learning: Object.freeze({
      regressionTestCandidate: true,
      executePayload: false,
      releaseFromQuarantine: false,
      inferIntent: false
    })
  });
}

export const backstitchSignals = Object.freeze(Object.keys(SIGNALS));
