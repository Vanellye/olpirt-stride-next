import { createHash } from "node:crypto";

/**
 * Normalizes content received through a separately authorized source adapter.
 * This module does not tune radios, scrape restricted streams, or bypass access controls.
 */
export class BroadcastIngest {
  #sources = new Map();
  register(source) {
    if (!source?.id || typeof source.subscribe !== "function") throw new TypeError("Source requires id and subscribe()");
    if (source.authorized !== true) throw new Error("Broadcast source must be explicitly authorized");
    this.#sources.set(source.id, source);
  }

  async receive(sourceId, onFrame) {
    const source = this.#sources.get(sourceId);
    if (!source) throw new Error("Unknown broadcast source");
    if (typeof onFrame !== "function") throw new TypeError("Frame handler required");
    return source.subscribe(async frame => {
      if (!frame || frame.payload === undefined) return;
      const payload = Buffer.isBuffer(frame.payload) ? frame.payload : Buffer.from(frame.payload);
      const digest = createHash("sha256").update(payload).digest("hex");
      const signatureVerified = typeof source.verifyFrame === "function" && await source.verifyFrame(frame) === true;
      await onFrame(Object.freeze({
        sourceId,
        receivedAt: Date.now(),
        sequence: frame.sequence ?? null,
        contentType: frame.contentType || "application/octet-stream",
        payload,
        digest,
        provenance: Object.freeze({
          source: source.provenance || "unspecified-authorized-source",
          authorization: "adapter-declared; verify source credentials independently",
          signatureVerified
        })
      }));
    });
  }

  sources() {
    return [...this.#sources.values()].map(source => Object.freeze({
      id: source.id,
      medium: source.medium || "unspecified",
      authorized: source.authorized === true,
      provenance: source.provenance || "unspecified"
    }));
  }
}

/** A deterministic fixture for unit tests; not a live broadcast receiver. */
export class VirtualBroadcastSource {
  constructor({ id = "virtual-broadcast", frames = [], authorized = true } = {}) {
    this.id = id;
    this.frames = frames;
    this.authorized = authorized;
    this.medium = "simulation";
    this.provenance = "local-test-fixture";
  }
  async subscribe(handler) { for (const frame of this.frames) await handler(frame); }
}
