import { createHash, createPublicKey, randomUUID, sign, verify } from "node:crypto";

const MAX_PAYLOAD_BYTES = 512 * 1024;

function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  }
  return JSON.stringify(value);
}

function keyFingerprint(publicKey) {
  return createHash("sha256").update(publicKey.export({ type: "spki", format: "der" })).digest("hex");
}

function unsignedFields(envelope) {
  return {
    version: envelope.version, messageId: envelope.messageId, senderId: envelope.senderId,
    keyId: envelope.keyId, createdAt: envelope.createdAt, expiresAt: envelope.expiresAt,
    contentType: envelope.contentType, payloadHex: envelope.payloadHex, digest: envelope.digest
  };
}

const toHex = value => Buffer.from(value).toString("hex");
const fromHex = value => {
  if (typeof value !== "string" || value.length % 2 !== 0 || !/^(?:[0-9a-f]{2})+$/i.test(value)) {
    throw new TypeError("Malformed hexadecimal binary field");
  }
  return Buffer.from(value, "hex");
};

/** Binary payloads and Ed25519 signatures use hexadecimal wire fields; no Base64 encoding. */
export function createEnvelope({ payload, senderId, privateKey, contentType = "application/octet-stream", ttlMs = 300_000, now = Date.now(), messageId = randomUUID() } = {}) {
  if (!senderId || typeof senderId !== "string") throw new TypeError("A stable senderId is required");
  if (!privateKey) throw new TypeError("An Ed25519 private key is required");
  if (!Number.isFinite(now) || !Number.isFinite(ttlMs) || ttlMs <= 0) throw new RangeError("A positive TTL and valid creation time are required");
  const bytes = Buffer.isBuffer(payload) ? Buffer.from(payload) : Buffer.from(payload ?? "");
  if (!bytes.length || bytes.length > MAX_PAYLOAD_BYTES) throw new RangeError("Payload size outside envelope policy");
  const publicKey = createPublicKey(privateKey);
  if (publicKey.asymmetricKeyType !== "ed25519") throw new TypeError("Only Ed25519 identity keys are supported");
  const fields = {
    version: 1, messageId, senderId, keyId: keyFingerprint(publicKey),
    createdAt: now, expiresAt: now + ttlMs, contentType: String(contentType),
    payloadHex: toHex(bytes), digest: createHash("sha256").update(bytes).digest("hex")
  };
  const signatureHex = sign(null, Buffer.from(canonical(fields)), privateKey).toString("hex");
  return Object.freeze({ ...fields, signatureHex });
}

/** Bounded in-memory replay ledger; production must persist it with delivery state. */
export class ReplayGuard {
  #seen = new Map();
  constructor({ maxEntries = 100_000 } = {}) { this.maxEntries = maxEntries; }
  #expire(now) { for (const [id, expiry] of this.#seen) if (expiry <= now) this.#seen.delete(id); }
  has(messageId, now = Date.now()) { this.#expire(now); return this.#seen.has(messageId); }
  accept(messageId, expiresAt, now = Date.now()) {
    this.#expire(now);
    if (!messageId || this.#seen.has(messageId) || this.#seen.size >= this.maxEntries) return false;
    this.#seen.set(messageId, expiresAt);
    return true;
  }
  get size() { return this.#seen.size; }
}

/** trustedKeys is an operator-controlled Map<keyFingerprint, publicKey>. */
export function verifyEnvelope(envelope, { trustedKeys, now = Date.now(), replayGuard } = {}) {
  const fail = reason => Object.freeze({ ok: false, reason });
  if (!envelope || envelope.version !== 1) return fail("unsupported-envelope");
  if (!Number.isFinite(envelope.createdAt) || !Number.isFinite(envelope.expiresAt) || envelope.expiresAt <= now || envelope.createdAt > now + 30_000) return fail("expired-or-invalid-time");
  if (typeof envelope.payloadHex !== "string" || typeof envelope.signatureHex !== "string") return fail("malformed-envelope");
  const publicKey = trustedKeys?.get(envelope.keyId);
  if (!publicKey) return fail("untrusted-sender-key");
  try {
    if (keyFingerprint(publicKey) !== envelope.keyId) return fail("key-fingerprint-mismatch");
    const bytes = fromHex(envelope.payloadHex);
    const signature = fromHex(envelope.signatureHex);
    if (!bytes.length || bytes.length > MAX_PAYLOAD_BYTES || signature.length !== 64) return fail("payload-or-signature-size-policy");
    const digest = createHash("sha256").update(bytes).digest("hex");
    if (digest !== envelope.digest) return fail("payload-digest-mismatch");
    const valid = verify(null, Buffer.from(canonical(unsignedFields(envelope))), publicKey, signature);
    if (!valid) return fail("signature-invalid");
    if (replayGuard && !replayGuard.accept(envelope.messageId, envelope.expiresAt, now)) return fail("replay-or-replay-capacity");
    return Object.freeze({
      ok: true, senderId: envelope.senderId, messageId: envelope.messageId,
      contentType: envelope.contentType, digest, payload: Buffer.from(bytes)
    });
  } catch { return fail("malformed-envelope"); }
}
