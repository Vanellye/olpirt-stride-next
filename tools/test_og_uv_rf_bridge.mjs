import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createSignalTransportBridge, createUvSignalEnvelope } from "../artiq/network/og-uv-rf-bridge.mjs";

const observation = () => ({
  wavelengthNm: 332,
  irradianceWm2: 0.42,
  uncertaintyWm2: 0.02,
  calibrated: true,
  calibrationId: "cal-332nm-lab-01",
  instrument: "uv-sensor-fixture"
});

test("UV observation becomes a provenance-preserving UVA telemetry envelope", () => {
  const input = observation();
  const envelope = createUvSignalEnvelope(input, { sourceId: "sensor-test", observedAt: 1760000000000, id: "evt-1" });
  assert.equal(envelope.schema, "og.signal.uv.v1");
  assert.equal(envelope.band, "UVA");
  assert.equal(envelope.wavelengthNm, 332);
  assert.deepEqual(envelope.provenance.rawObservation, input);
  assert.equal(envelope.provenance.digest, createHash("sha256").update(JSON.stringify(input)).digest("hex"));
  assert.equal(input.wavelengthNm, 332, "source observation remains unchanged");
});

test("rejects uncalibrated, out-of-range and malformed measurements", () => {
  assert.throws(() => createUvSignalEnvelope({ ...observation(), calibrated: false }, { sourceId: "s" }), /calibrated/);
  assert.throws(() => createUvSignalEnvelope({ ...observation(), wavelengthNm: 401 }, { sourceId: "s" }), /UV range/);
  assert.throws(() => createUvSignalEnvelope({ ...observation(), irradianceWm2: -1 }, { sourceId: "s" }), /finite number/);
  assert.throws(() => createUvSignalEnvelope({ ...observation(), calibrationId: "" }, { sourceId: "s" }), /calibrationId/);
});

test("bridge transmits normalized data only through an explicitly authorized telemetry adapter", async () => {
  const envelope = createUvSignalEnvelope(observation(), { sourceId: "sensor-test" });
  let sent;
  const adapter = {
    id: "rf-or-ip-adapter-fixture",
    authorized: true,
    capabilities: ["telemetry:send"],
    async send(frame) {
      sent = frame;
      return { accepted: true, digest: frame.digest, id: "receipt-1" };
    }
  };
  const result = await createSignalTransportBridge(adapter).transmit(envelope);
  assert.equal(result.accepted, true);
  assert.equal(result.receiptId, "receipt-1");
  assert.equal(sent.contentType, "application/og-signal+json");
  assert.equal(JSON.parse(sent.payload.toString()).band, "UVA");
});

test("bridge fails closed for unauthorized adapters, missing capability and invalid receipts", async () => {
  const envelope = createUvSignalEnvelope(observation(), { sourceId: "sensor-test" });
  const unauthorized = { id: "no-auth", authorized: false, capabilities: ["telemetry:send"], send: async () => ({ accepted: true }) };
  await assert.rejects(() => createSignalTransportBridge(unauthorized).transmit(envelope), /not explicitly authorized/);
  const noCapability = { id: "no-cap", authorized: true, capabilities: [], send: async () => ({ accepted: true }) };
  await assert.rejects(() => createSignalTransportBridge(noCapability).transmit(envelope), /lacks telemetry:send/);
  const badReceipt = { id: "bad-receipt", authorized: true, capabilities: ["telemetry:send"], send: async () => ({ accepted: true, digest: "wrong" }) };
  await assert.rejects(() => createSignalTransportBridge(badReceipt).transmit(envelope), /digest mismatch/);
});

test("bridge rejects non-OG signal envelopes", async () => {
  const adapter = { id: "fixture", authorized: true, capabilities: ["telemetry:send"], send: async () => ({ accepted: true }) };
  await assert.rejects(() => createSignalTransportBridge(adapter).transmit({ schema: "other" }), /unsupported signal envelope/);
});
