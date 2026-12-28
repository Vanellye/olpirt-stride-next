import {
  createHash, createPublicKey, webcrypto,
  diffieHellman, encapsulate, decapsulate, generateKeyPairSync, hkdfSync,
  randomBytes, sign, verify
} from "node:crypto";

const VERSION = 1;
const SUITE = "OTI-HYBRID-MLKEM768-X25519-MLDSA65-AES256GCM-SHA384";
const CONTEXT = Buffer.from("7OG-OTI-QUANTUM-RESILIENT-CHANNEL-v1");
const MAX_FRAME_BYTES = 1024 * 1024;
const LIVE_QRC_SESSIONS = new WeakSet();
const nowMs = () => Date.now();
const hex = bytes => Buffer.from(bytes).toString("hex");
const unhex = (value, { allowEmpty = false } = {}) => {
  if (allowEmpty && value === "") return Buffer.alloc(0);
  if (typeof value !== "string" || value.length % 2 || !/^(?:[0-9a-f]{2})+$/i.test(value)) {
    throw new TypeError("Malformed hexadecimal field");
  }
  return Buffer.from(value, "hex");
};
const sha256 = bytes => createHash("sha256").update(bytes).digest();
const canonical = value => {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") return "{" + Object.keys(value).sort().map(k => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
  return JSON.stringify(value);
};
const fingerprint = key => sha256(key.export({ type: "spki", format: "der" })).toString("hex");
const assertIdentity = identity => {
  if (!identity?.id || typeof identity.id !== "string" || !identity.privateKey || !identity.publicKey) throw new TypeError("A provisioned OTI ML-DSA identity is required");
  if (identity.publicKey.asymmetricKeyType !== "ml-dsa-65" || identity.privateKey.asymmetricKeyType !== "ml-dsa-65") throw new TypeError("OTI identity must use ML-DSA-65");
  const actual = fingerprint(identity.publicKey);
  if (actual !== identity.fingerprint || pubDerHex(identity.publicKey) !== identity.publicKeyHex) throw new Error("OTI identity metadata does not match its public key");
};
const pubDerHex = key => key.export({ type: "spki", format: "der" }).toString("hex");
const importPublic = value => createPublicKey({ key: unhex(value), type: "spki", format: "der" });
const signed = (fields, privateKey) => ({ ...fields, signatureHex: sign(null, Buffer.from(canonical(fields)), privateKey).toString("hex") });
const verifySigned = (record, publicKey) => {
  const { signatureHex, ...fields } = record;
  return verify(null, Buffer.from(canonical(fields)), publicKey, unhex(signatureHex));
};
const hashRecord = value => sha256(Buffer.from(canonical(value)));
const assertTime = (createdAt, now, maxSkewMs) => {
  if (!Number.isFinite(createdAt) || Math.abs(now - createdAt) > maxSkewMs) throw new Error("Handshake timestamp outside policy");
};
const deriveMaterial = (kemSecret, dhSecret, salt, transcriptHash) => {
  const ikm = Buffer.concat([Buffer.from(kemSecret), Buffer.from(dhSecret)]);
  try {
    return Buffer.from(hkdfSync("sha384", ikm, salt, Buffer.concat([CONTEXT, transcriptHash]), 72));
  } finally {
    ikm.fill(0);
  }
};
const ivFor = (prefix, sequence) => {
  const iv = Buffer.alloc(12);
  prefix.copy(iv, 0);
  iv.writeBigUInt64BE(sequence, 4);
  return iv;
};

async function makeSession(material, role) {
  const i2rKey = Buffer.from(material.subarray(0, 32));
  const r2iKey = Buffer.from(material.subarray(32, 64));
  const i2rPrefix = Buffer.from(material.subarray(64, 68));
  const r2iPrefix = Buffer.from(material.subarray(68, 72));
  material.fill(0);
  const txKey = role === "initiator" ? i2rKey : r2iKey;
  const rxKey = role === "initiator" ? r2iKey : i2rKey;
  const txPrefix = role === "initiator" ? i2rPrefix : r2iPrefix;
  const rxPrefix = role === "initiator" ? r2iPrefix : i2rPrefix;
  const txCryptoKey = await webcrypto.subtle.importKey("raw", txKey, "AES-GCM", false, ["encrypt"]);
  const rxCryptoKey = await webcrypto.subtle.importKey("raw", rxKey, "AES-GCM", false, ["decrypt"]);
  let sent = 0n;
  let received = 0n;
  let closed = false;

  async function sealOne(payload, aad = Buffer.alloc(0)) {
    if (closed) throw new Error("OTI channel is closed");
    const plain = Buffer.isBuffer(payload) ? payload : Buffer.from(payload);
    if (!plain.length || plain.length > MAX_FRAME_BYTES) throw new RangeError("Payload outside frame policy");
    if (sent >= 0xffffffffffffffffn) throw new Error("OTI send sequence exhausted");
    const sequence = ++sent;
    const aadBytes = Buffer.from(aad);
    const iv = ivFor(txPrefix, sequence);
    const header = Buffer.from(canonical({ version: VERSION, suite: SUITE, sequence: sequence.toString(), aadHex: hex(aadBytes) }));
    const encrypted = await webcrypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: header, tagLength: 128 },
      txCryptoKey,
      plain
    );
    return Object.freeze({ version: VERSION, suite: SUITE, sequence: sequence.toString(), aadHex: hex(aadBytes), ciphertextHex: hex(Buffer.from(encrypted)) });
  }

  async function openOne(frame) {
    if (closed) throw new Error("OTI channel is closed");
    if (frame?.version !== VERSION || frame?.suite !== SUITE) throw new Error("Unsupported OTI frame");
    if (!/^[1-9][0-9]{0,19}$/.test(frame.sequence)) throw new Error("Invalid OTI sequence");
    const sequence = BigInt(frame.sequence);
    if (sequence <= received || sequence > 0xffffffffffffffffn) throw new Error("Replay or invalid sequence rejected");
    const encrypted = unhex(frame.ciphertextHex);
    const aad = unhex(frame.aadHex, { allowEmpty: true });
    if (encrypted.length < 17 || encrypted.length > MAX_FRAME_BYTES + 16) throw new Error("Frame size policy rejected");
    const header = Buffer.from(canonical({ version: VERSION, suite: SUITE, sequence: frame.sequence, aadHex: frame.aadHex }));
    const plain = await webcrypto.subtle.decrypt(
      { name: "AES-GCM", iv: ivFor(rxPrefix, sequence), additionalData: header, tagLength: 128 },
      rxCryptoKey,
      encrypted
    );
    received = sequence;
    return Buffer.from(plain);
  }

  const channel = Object.freeze({
    role,
    suite: SUITE,
    seal: (payload, aad) => sealOne(payload, aad),
    open: frame => openOne(frame),
    // Bounded asynchronous Web Crypto batch dispatch; unique nonces are reserved before each operation.
    sealBatch: async (items, { concurrency = 8 } = {}) => {
      if (!Array.isArray(items) || items.length > 256) throw new RangeError("Batch must contain at most 256 frames");
      if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 32) throw new RangeError("Concurrency must be 1..32");
      const output = new Array(items.length);
      let cursor = 0;
      const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
        while (true) {
          const index = cursor++;
          if (index >= items.length) return;
          output[index] = await sealOne(items[index].payload, items[index].aad);
        }
      });
      await Promise.all(workers);
      return output;
    },
    openBatch: async frames => {
      if (!Array.isArray(frames) || frames.length > 256) throw new RangeError("Batch must contain at most 256 frames");
      const ordered = [...frames].sort((a, b) => BigInt(a.sequence) < BigInt(b.sequence) ? -1 : 1);
      const opened = [];
      for (const frame of ordered) opened.push(await openOne(frame));
      return opened;
    },
    close() {
      if (closed) return;
      closed = true;
      for (const key of [i2rKey, r2iKey, i2rPrefix, r2iPrefix]) key.fill(0);
    },
    stats: () => Object.freeze({ sent: sent.toString(), received: received.toString(), closed })
  });
  LIVE_QRC_SESSIONS.add(channel);
  return channel;
}

/** Create a durable operator identity using NIST ML-DSA-65. */
export function createOtiQuantumIdentity({ id } = {}) {
  if (!id || typeof id !== "string") throw new TypeError("Identity id is required");
  const pair = generateKeyPairSync("ml-dsa-65");
  return Object.freeze({
    id,
    publicKey: pair.publicKey,
    privateKey: pair.privateKey,
    publicKeyHex: pubDerHex(pair.publicKey),
    fingerprint: fingerprint(pair.publicKey),
    algorithm: "ML-DSA-65"
  });
}

/**
 * Initiator handshake. Trust stores are operator-managed Maps of SHA-256 SPKI
 * fingerprints to ML-DSA-65 public KeyObjects. No automatic trust-on-first-use.
 */
export function createOtiQuantumInitiator({ identity, trustedResponders, now = nowMs(), maxClockSkewMs = 120_000 } = {}) {
  assertIdentity(identity);
  if (!(trustedResponders instanceof Map)) throw new TypeError("trustedResponders Map is required");
  const kem = generateKeyPairSync("ml-kem-768");
  const dh = generateKeyPairSync("x25519");
  const nonce = randomBytes(32);
  const fields = {
    version: VERSION, suite: SUITE, initiatorId: identity.id,
    initiatorKeyHex: identity.publicKeyHex, initiatorKeyId: identity.fingerprint,
    kemPublicKeyHex: pubDerHex(kem.publicKey), dhPublicKeyHex: pubDerHex(dh.publicKey),
    nonceHex: hex(nonce), createdAt: now
  };
  const offer = Object.freeze(signed(fields, identity.privateKey));
  let completed = false;

  return Object.freeze({
    offer,
    async complete(response) {
      if (completed) throw new Error("Handshake offer already consumed");
      completed = true;
      if (response?.version !== VERSION || response?.suite !== SUITE) throw new Error("Unsupported OTI handshake suite");
      assertTime(response.createdAt, nowMs(), maxClockSkewMs);
      const responderKey = trustedResponders.get(response.responderKeyId);
      if (!responderKey || responderKey.asymmetricKeyType !== "ml-dsa-65" || fingerprint(responderKey) !== response.responderKeyId) throw new Error("Responder identity is not enrolled");
      if (fingerprint(importPublic(response.responderKeyHex)) !== response.responderKeyId) throw new Error("Responder key fingerprint mismatch");
      if (response.offerDigest !== hashRecord(offer).toString("hex")) throw new Error("Handshake transcript mismatch");
      if (!verifySigned(response, responderKey)) throw new Error("Responder ML-DSA signature invalid");
      const dhSecret = diffieHellman({ privateKey: dh.privateKey, publicKey: importPublic(response.dhPublicKeyHex) });
      const kemSecret = decapsulate(kem.privateKey, unhex(response.kemCiphertextHex));
      const transcript = sha256(Buffer.from(canonical({ offer, response })));
      const salt = sha256(Buffer.concat([nonce, unhex(response.nonceHex)]));
      const material = deriveMaterial(kemSecret, dhSecret, salt, transcript);
      return await makeSession(material, "initiator");
    }
  });
}

/** Responder authenticates the initiator before deriving any session keys. */
export async function acceptOtiQuantumOffer(offer, { identity, trustedInitiators, now = nowMs(), maxClockSkewMs = 120_000 } = {}) {
  assertIdentity(identity);
  if (!(trustedInitiators instanceof Map)) throw new TypeError("trustedInitiators Map is required");
  if (offer?.version !== VERSION || offer?.suite !== SUITE) throw new Error("Unsupported OTI handshake suite");
  assertTime(offer.createdAt, now, maxClockSkewMs);
  const initiatorKey = trustedInitiators.get(offer.initiatorKeyId);
  if (!initiatorKey || initiatorKey.asymmetricKeyType !== "ml-dsa-65" || fingerprint(initiatorKey) !== offer.initiatorKeyId) throw new Error("Initiator identity is not enrolled");
  if (fingerprint(importPublic(offer.initiatorKeyHex)) !== offer.initiatorKeyId) throw new Error("Initiator key fingerprint mismatch");
  if (!verifySigned(offer, initiatorKey)) throw new Error("Initiator ML-DSA signature invalid");

  const kemPublic = importPublic(offer.kemPublicKeyHex);
  if (kemPublic.asymmetricKeyType !== "ml-kem-768") throw new Error("Expected ML-KEM-768 recipient key");
  const dhPublic = importPublic(offer.dhPublicKeyHex);
  if (dhPublic.asymmetricKeyType !== "x25519") throw new Error("Expected X25519 ephemeral key");
  const dh = generateKeyPairSync("x25519");
  const dhSecret = diffieHellman({ privateKey: dh.privateKey, publicKey: dhPublic });
  const encapsulated = encapsulate(kemPublic);
  const nonce = randomBytes(32);
  const responseFields = {
    version: VERSION, suite: SUITE, responderId: identity.id,
    responderKeyHex: identity.publicKeyHex, responderKeyId: identity.fingerprint,
    offerDigest: hashRecord(offer).toString("hex"),
    dhPublicKeyHex: pubDerHex(dh.publicKey),
    kemCiphertextHex: hex(encapsulated.ciphertext),
    nonceHex: hex(nonce), createdAt: nowMs()
  };
  const response = Object.freeze(signed(responseFields, identity.privateKey));
  const transcript = sha256(Buffer.from(canonical({ offer, response })));
  const salt = sha256(Buffer.concat([unhex(offer.nonceHex), nonce]));
  const material = deriveMaterial(encapsulated.sharedKey, dhSecret, salt, transcript);
  return Object.freeze({ response, session: await makeSession(material, "responder") });
}

/** Fingerprint helper for out-of-band identity enrollment. */
export function otiQuantumFingerprint(publicKey) {
  return fingerprint(publicKey);
}


/** True only for a live session created by a completed OTI-QRC handshake. */
export function isOtiQuantumSession(session) {
  return Boolean(session && LIVE_QRC_SESSIONS.has(session) && session.stats().closed === false);
}
