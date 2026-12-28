import { createHash, createPublicKey, randomUUID, sign, verify } from "node:crypto";

const MAX_PAYLOAD_BYTES = 1024 * 1024;

function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  }
  return JSON.stringify(value);
}

function keyFingerprint(publicKey) {
  const der = publicKey.export({ type: "spki", format: "der" });
  return createHash("sha256").update(der).digest("hex");
}

function unsignedFields(envelope) {
  return {
    version: envelope.version,
    messageId: envelope.messageId,
    senderId: envelope.senderId,
    keyId: envelope.keyId,
    createdAt: envelope.createdAt,
    expiresAt: envelope.expiresAt,
    contentType: envelope.contentType,
    payload: envelope.payload,
    digest: envelope.digest
  };
}

/**
 * OTI authenticated envelope.
 * This binds payload bytes to a sender key, expiry, content type and unique ID.
 * Key enrollment, rotation and revocation remain explicit operator duties.
 */
export function createEnvelope({ payload, senderId, privateKey, contentType = "application/octet-stream", ttlMs = 300_000, now = Date.now(), messageId = randomUUID() } = {}) {
  if (!senderId || typeof senderId !== "string") throw new TypeError("A stable senderId is required");
  if (!privateKey) throw new TypeError("An Ed25519 private key is required");
  if (!Number.isFinite(now) || !Number.isFinite(ttlMs) || ttlMs <= 0) throw new RangeError("A positive TTL and valid creation time are required");
  const bytes = Buffer.isBuffer(payload) ? Buffer.from(payload) : Buffer.from(payload ?? "");
  if (!bytes.length || bytes.length > MAX_PAYLOAD_BYTES) throw new RangeError("Payload size outside envelope policy");
  const publicKey = createPublicKey(privateKey);
  if (publicKey.asymmetricKeyType !== "ed25519") throw new TypeError("Only Ed25519 identity keys are supported");
  const fields = {
    version: 1,
    messageId,
    senderId,
    keyId: keyFingerprint(publicKey),
    createdAt: now,
    expiresAt: now + ttlMs,
    contentType: String(contentType),
    payload: bytes.toString("base64"),
    digest: createHash("sha256").update(bytes).digest("hex")
  };
  const signature = sign(null, Buffer.from(canonical(fields)), privateKey).toString("base64");
  return Object.freeze({ ...fields, signature });
}

/** Bounded in-memory replay guard; production should persist this state per trust domain. */
export class ReplayGuard {
  #seen = new Map();
  constructor({ maxEntries = 100_000 } = {}) { this.maxEntries = maxEntries; }

  accept(messageId, expiresAt, now = Date.now()) {
    for (const [id, expiry] of this.#seen) if (expiry <= now) this.#seen.delete(id);
    if (!messageId || this.#seen.has(messageId) || this.#seen.size >= this.maxEntries) return false;
    this.#seen.set(messageId, expiresAt);
    return true;
  }

  get size() { return this.#seen.size; }
}

/**
 * trustedKeys is an operator-controlled Map<keyFingerprint, publicKey>.
 * Verification never trusts a sender's self-asserted "verified" boolean.
 */
export function verifyEnvelope(envelope, { trustedKeys, now = Date.now(), replayGuard } = {}) {
  const fail = reason => Object.freeze({ ok: false, reason });
  if (!envelope || envelope.version !== 1) return fail("unsupported-envelope");
  if (!Number.isFinite(envelope.createdAt) || !Number.isFinite(envelope.expiresAt) || envelope.expiresAt <= now || envelope.createdAt > now + 30_000) return fail("expired-or-invalid-time");
  if (typeof envelope.payload !== "string" || typeof envelope.signature !== "string") return fail("malformed-envelope");
  const publicKey = trustedKeys?.get(envelope.keyId);
  if (!publicKey) return fail("untrusted-sender-key");
  try {
    if (keyFingerprint(publicKey) !== envelope.keyId) return fail("key-fingerprint-mismatch");
    const bytes = Buffer.from(envelope.payload, "base64");
    if (!bytes.length || bytes.length > MAX_PAYLOAD_BYTES) return fail("payload-size-policy");
    const digest = createHash("sha256").update(bytes).digest("hex");
    if (digest !== envelope.digest) return fail("payload-digest-mismatch");
    const valid = verify(null, Buffer.from(canonical(unsignedFields(envelope))), publicKey, Buffer.from(envelope.signature, "base64"));
    if (!valid) return fail("signature-invalid");
    if (replayGuard && !replayGuard.accept(envelope.messageId, envelope.expiresAt, now)) return fail("replay-or-replay-capacity");
    return Object.freeze({
      ok: true,
      senderId: envelope.senderId,
      messageId: envelope.messageId,
      contentType: envelope.contentType,
      digest,
      payload: Buffer.from(bytes)
    });
  } catch {
    return fail("malformed-envelope");
  }
}
