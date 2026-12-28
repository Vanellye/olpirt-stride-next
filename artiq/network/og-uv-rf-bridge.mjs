import { createHash, randomUUID } from "node:crypto";

const finite = (value, name, min = 0) => {
  if (!Number.isFinite(value) || value < min) throw new TypeError(name + " must be a finite number >= " + min);
  return value;
};

/**
 * Normalize a calibrated UV sensor observation into a provenance-preserving
 * telemetry envelope. This is data adaptation, not optical-to-RF conversion.
 */
export function createUvSignalEnvelope(observation, { sourceId, observedAt = Date.now(), id = randomUUID() } = {}) {
  if (!observation || typeof observation !== "object" || Array.isArray(observation)) {
    throw new TypeError("observation must be an object");
  }
  if (typeof sourceId !== "string" || !sourceId.trim()) throw new TypeError("sourceId is required");
  if (!Number.isFinite(observedAt) || observedAt <= 0) throw new TypeError("observedAt must be a positive Unix timestamp in milliseconds");
  const wavelengthNm = finite(observation.wavelengthNm, "wavelengthNm", 100);
  if (wavelengthNm > 400) throw new RangeError("wavelengthNm must be within the UV range (100–400 nm)");
  const irradianceWm2 = finite(observation.irradianceWm2, "irradianceWm2");
  const uncertaintyWm2 = finite(observation.uncertaintyWm2, "uncertaintyWm2");
  if (uncertaintyWm2 > irradianceWm2 && irradianceWm2 !== 0) {
    throw new RangeError("uncertaintyWm2 cannot exceed irradianceWm2 for this measurement contract");
  }
  if (observation.calibrated !== true) throw new Error("UV observation must be explicitly calibrated");
  if (typeof observation.calibrationId !== "string" || !observation.calibrationId.trim()) {
    throw new TypeError("calibrationId is required");
  }
  const raw = structuredClone(observation);
  const rawJson = JSON.stringify(raw);
  const digest = createHash("sha256").update(rawJson).digest("hex");
  const band = wavelengthNm >= 315 ? "UVA" : wavelengthNm >= 280 ? "UVB" : "UVC";
  return Object.freeze({
    schema: "og.signal.uv.v1",
    id,
    source: Object.freeze({ id: sourceId, calibrationId: observation.calibrationId }),
    observedAt,
    medium: "optical-uv",
    band,
    wavelengthNm,
    irradianceWm2,
    uncertaintyWm2,
    units: Object.freeze({ wavelength: "nm", irradiance: "W/m^2" }),
    provenance: Object.freeze({ algorithm: "SHA-256", digest, rawObservation: raw })
  });
}

/**
 * Wrap an operator-provided transport adapter. The adapter must explicitly
 * attest authorization and telemetry capability. No radio controls, tuning,
 * spectrum selection, or cellular-band creation are exposed by this API.
 */
export function createSignalTransportBridge(adapter) {
  if (!adapter || typeof adapter.id !== "string" || typeof adapter.send !== "function") {
    throw new TypeError("adapter requires id and send()");
  }
  return Object.freeze({
    id: adapter.id,
    async transmit(envelope) {
      if (envelope?.schema !== "og.signal.uv.v1") throw new TypeError("unsupported signal envelope");
      if (adapter.authorized !== true) throw new Error("transport adapter is not explicitly authorized");
      if (!Array.isArray(adapter.capabilities) || !adapter.capabilities.includes("telemetry:send")) {
        throw new Error("transport adapter lacks telemetry:send capability");
      }
      const payload = Buffer.from(JSON.stringify(envelope), "utf8");
      const digest = createHash("sha256").update(payload).digest("hex");
      const receipt = await adapter.send(Object.freeze({ payload, digest, contentType: "application/og-signal+json" }));
      if (!receipt || receipt.accepted !== true || receipt.digest !== digest) {
        throw new Error("transport receipt missing or digest mismatch");
      }
      return Object.freeze({ accepted: true, adapterId: adapter.id, digest, receiptId: receipt.id || null });
    }
  });
}
