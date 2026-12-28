import { createHash, randomBytes, sign as signSignature, verify as verifySignature } from "node:crypto";
import { isOtiQuantumSession } from "./oti-quantum-channel.mjs";

const SEMANTIC_CONTRACT = "oti-envelope-v1";
const TRANSITION_VERSION = 1;
const MAX_CLOCK_SKEW_MS = 120_000;
const MAX_EVENTS = 100_000;
const HEX_256 = /^[0-9a-f]{64}$/i;

const canonical = value => {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  return JSON.stringify(value);
};
const fingerprint = key => createHash("sha256").update(key.export({ type: "spki", format: "der" })).digest("hex");
const signedFields = record => {
  const { signatureHex, ...fields } = record;
  return fields;
};
const verifyRecord = (record, key) => {
  if (!record || typeof record.signatureHex !== "string" || !/^(?:[0-9a-f]{2})+$/i.test(record.signatureHex)) return false;
  try {
    return verifySignature(null, Buffer.from(canonical(signedFields(record))), key, Buffer.from(record.signatureHex, "hex"));
  } catch { return false; }
};

/**
 * OTI Cryptographic Agility Catalogue.
 * These are protocol profiles assembled from published standards, not
 * newly invented ciphers. Only profiles with an independently validated
 * runtime adapter may be activated.
 */
export const OTI_ALGORITHM_PROFILES = Object.freeze([
  { id: "OTI-QRC-01", name: "Aegis-Hybrid", kem: ["ML-KEM-768", "X25519"], signatures: ["ML-DSA-65"], aead: "AES-256-GCM", kdf: "HKDF-SHA-384", strengthTier: 3, semanticContract: SEMANTIC_CONTRACT, runtime: "existing-qrc-adapter" },
  { id: "OTI-QRC-02", name: "Citadel-Hybrid", kem: ["ML-KEM-1024", "X448"], signatures: ["ML-DSA-87"], aead: "AES-256-GCM", kdf: "HKDF-SHA-512", strengthTier: 5, semanticContract: SEMANTIC_CONTRACT, runtime: "adapter-required" },
  { id: "OTI-QRC-03", name: "Obsidian-Dual-Sign", kem: ["ML-KEM-768", "X25519"], signatures: ["ML-DSA-65", "SLH-DSA-SHA2-128s"], aead: "ChaCha20-Poly1305", kdf: "HKDF-SHA-384", strengthTier: 3, semanticContract: SEMANTIC_CONTRACT, runtime: "adapter-required" },
  { id: "OTI-QRC-04", name: "Granite-Dual-Sign", kem: ["ML-KEM-1024", "X448"], signatures: ["ML-DSA-87", "SLH-DSA-SHA2-256s"], aead: "ChaCha20-Poly1305", kdf: "HKDF-SHA-512", strengthTier: 5, semanticContract: SEMANTIC_CONTRACT, runtime: "adapter-required" },
  { id: "OTI-QRC-05", name: "Sentry-Hash-Sign", kem: ["ML-KEM-768", "X25519"], signatures: ["SLH-DSA-SHA2-128s"], aead: "AES-256-GCM", kdf: "HKDF-SHA-512", strengthTier: 3, semanticContract: SEMANTIC_CONTRACT, runtime: "adapter-required" },
  { id: "OTI-QRC-06", name: "Bastion-Hash-Sign", kem: ["ML-KEM-1024", "X448"], signatures: ["SLH-DSA-SHA2-256s"], aead: "AES-256-GCM", kdf: "HKDF-SHA-384", strengthTier: 5, semanticContract: SEMANTIC_CONTRACT, runtime: "adapter-required" },
  { id: "OTI-QRC-07", name: "Aegis-Stream", kem: ["ML-KEM-768", "X25519"], signatures: ["ML-DSA-65"], aead: "ChaCha20-Poly1305", kdf: "HKDF-SHA-512", strengthTier: 3, semanticContract: SEMANTIC_CONTRACT, runtime: "adapter-required" },
  { id: "OTI-QRC-08", name: "Citadel-Stream", kem: ["ML-KEM-1024", "X448"], signatures: ["ML-DSA-87"], aead: "ChaCha20-Poly1305", kdf: "HKDF-SHA-384", strengthTier: 5, semanticContract: SEMANTIC_CONTRACT, runtime: "adapter-required" },
  { id: "OTI-QRC-09", name: "Obsidian-AES-Dual", kem: ["ML-KEM-768", "X25519"], signatures: ["ML-DSA-65", "SLH-DSA-SHA2-128s"], aead: "AES-256-GCM", kdf: "HKDF-SHA-512", strengthTier: 3, semanticContract: SEMANTIC_CONTRACT, runtime: "adapter-required" },
  { id: "OTI-QRC-10", name: "Granite-AES-Dual", kem: ["ML-KEM-1024", "X448"], signatures: ["ML-DSA-87", "SLH-DSA-SHA2-256s"], aead: "AES-256-GCM", kdf: "HKDF-SHA-384", strengthTier: 5, semanticContract: SEMANTIC_CONTRACT, runtime: "adapter-required" },
  { id: "OTI-QRC-11", name: "Granite-Stream-Dual", kem: ["ML-KEM-1024", "X448"], signatures: ["ML-DSA-87", "SLH-DSA-SHA2-256s"], aead: "ChaCha20-Poly1305", kdf: "HKDF-SHA-512", strengthTier: 5, semanticContract: SEMANTIC_CONTRACT, runtime: "adapter-required" }
].map(profile => Object.freeze({ ...profile, kem: Object.freeze([...profile.kem]), signatures: Object.freeze([...profile.signatures]) })));

const PROFILE_BY_ID = new Map(OTI_ALGORITHM_PROFILES.map(profile => [profile.id, profile]));
const ROTATION_TRIGGERS = new Set([
  "key_material_exposed",
  "secret_material_logged",
  "nonce_reuse",
  "algorithm_break",
  "policy_retirement"
]);

export class OtiAlgorithmSwitcher {
  #profile;
  #epoch;
  #adapters;
  #authorities;
  #observers;
  #adapterAuthorities;
  #seenEvents = new Map();
  #history = [];

  constructor({
    initialProfile = "OTI-QRC-01",
    initialEpoch = 1,
    adapters,
    trustedAuthorities,
    trustedObservers,
    trustedAdapterAuthorities,
    now = () => Date.now(),
    maxHistory = 256
  } = {}) {
    if (!PROFILE_BY_ID.has(initialProfile)) throw new TypeError("Unknown initial OTI profile");
    if (!Number.isSafeInteger(initialEpoch) || initialEpoch < 1) throw new RangeError("Invalid initial epoch");
    if (!(adapters instanceof Map) || !(trustedAuthorities instanceof Map) || !(trustedObservers instanceof Map) || !(trustedAdapterAuthorities instanceof Map)) {
      throw new TypeError("Adapter, authority and observer trust Maps are required");
    }
    this.#adapters = adapters;
    this.#authorities = trustedAuthorities;
    this.#observers = trustedObservers;
    this.#adapterAuthorities = trustedAdapterAuthorities;
    this.#profile = PROFILE_BY_ID.get(initialProfile);
    this.#epoch = initialEpoch;
    this.now = now;
    this.maxHistory = maxHistory;
    this.#assertAdapter(this.#profile.id);
  }

  #assertAdapter(profileId) {
    const adapter = this.#adapters.get(profileId);
    if (!adapter || adapter.profileId !== profileId || typeof adapter.seal !== "function" || typeof adapter.open !== "function") {
      throw new Error("Profile has no validated runtime adapter: " + profileId);
    }
    const attestation = adapter.validation;
    const authority = attestation && this.#adapterAuthorities.get(attestation.authorityFingerprint);
    const now = this.now();
    if (
      !attestation || attestation.profileId !== profileId || attestation.status !== "passed" ||
      attestation.profileFingerprint !== otiAlgorithmFingerprint(profileId) ||
      !HEX_256.test(attestation.evidenceDigestHex || "") ||
      !Number.isFinite(attestation.issuedAt) || !Number.isFinite(attestation.expiresAt) ||
      attestation.issuedAt > now + MAX_CLOCK_SKEW_MS || attestation.expiresAt <= now ||
      !authority || fingerprint(authority) !== attestation.authorityFingerprint ||
      !verifyRecord(attestation, authority)
    ) throw new Error("Runtime adapter lacks a current signed validation attestation: " + profileId);
    return adapter;
  }

  get state() {
    return Object.freeze({
      profileId: this.#profile.id,
      epoch: this.#epoch,
      semanticContract: this.#profile.semanticContract,
      suite: Object.freeze({ kem: this.#profile.kem, signatures: this.#profile.signatures, aead: this.#profile.aead, kdf: this.#profile.kdf }),
      history: Object.freeze([...this.#history])
    });
  }

  seal(payload, aad) {
    return this.#adapters.get(this.#profile.id).seal(payload, aad);
  }

  open(frame) {
    return this.#adapters.get(this.#profile.id).open(frame);
  }

  getCatalogue() {
    return OTI_ALGORITHM_PROFILES.map(profile => Object.freeze({
      ...profile,
      available: this.#adapters.has(profile.id),
      active: profile.id === this.#profile.id
    }));
  }

  #nextAvailableProfile() {
    const candidates = OTI_ALGORITHM_PROFILES.filter(profile =>
      profile.id !== this.#profile.id &&
      profile.semanticContract === this.#profile.semanticContract &&
      profile.strengthTier >= this.#profile.strengthTier &&
      this.#adapters.has(profile.id)
    );
    return candidates[0] || null;
  }

  /**
   * Apply a signed authority transition. Epochs are strictly monotonic;
   * semantic contract cannot change; weaker or unimplemented suites fail closed.
   */
  async applyTransition(envelope) {
    const now = this.now();
    const fields = signedFields(envelope);
    if (fields.version !== TRANSITION_VERSION || fields.previousEpoch !== this.#epoch || fields.nextEpoch !== this.#epoch + 1) {
      throw new Error("Stale, replayed or non-monotonic algorithm epoch");
    }
    if (fields.fromProfile !== this.#profile.id || !PROFILE_BY_ID.has(fields.toProfile)) throw new Error("Algorithm transition source or target mismatch");
    const target = PROFILE_BY_ID.get(fields.toProfile);
    if (target.semanticContract !== this.#profile.semanticContract) throw new Error("Semantic contract change is forbidden during rotation");
    if (target.strengthTier < this.#profile.strengthTier) throw new Error("Algorithm downgrade rejected");
    if (!ROTATION_TRIGGERS.has(fields.trigger)) throw new Error("Unrecognized rotation trigger");
    if (!Number.isFinite(fields.issuedAt) || !Number.isFinite(fields.expiresAt) || fields.expiresAt <= now || fields.issuedAt > now + MAX_CLOCK_SKEW_MS || now - fields.issuedAt > MAX_CLOCK_SKEW_MS) {
      throw new Error("Expired or out-of-policy transition");
    }
    if (typeof fields.nonceHex !== "string" || !/^(?:[0-9a-f]{2}){16,64}$/i.test(fields.nonceHex)) throw new Error("Invalid transition nonce");
    const authority = this.#authorities.get(fields.authorityFingerprint);
    if (!authority || fingerprint(authority) !== fields.authorityFingerprint || !verifyRecord(envelope, authority)) {
      throw new Error("Transition authority signature invalid or not enrolled");
    }
    const adapter = this.#assertAdapter(target.id);
    const prior = this.#profile;
    const priorEpoch = this.#epoch;
    const priorAdapter = this.#adapters.get(prior.id);
    if (typeof adapter.activate === "function") await adapter.activate({ epoch: fields.nextEpoch, previousProfile: prior.id });
    try {
      if (priorAdapter && typeof priorAdapter.deactivate === "function") await priorAdapter.deactivate({ nextProfile: target.id, nextEpoch: fields.nextEpoch });
    } catch (error) {
      if (typeof adapter.deactivate === "function") { try { await adapter.deactivate({ rollback: true }); } catch {} }
      throw error;
    }
    this.#profile = target;
    this.#epoch = fields.nextEpoch;
    const event = Object.freeze({
      from: prior.id, to: target.id, epoch: this.#epoch,
      trigger: fields.trigger, issuedAt: fields.issuedAt,
      authorityFingerprint: fields.authorityFingerprint
    });
    this.#history.push(event);
    if (this.#history.length > this.maxHistory) this.#history.shift();
    return Object.freeze({ ...event, adapter });
  }

  /**
   * A trusted observer's signed evidence can initiate immediate rotation.
   * A separately trusted authority must sign the actual profile transition.
   * Routine access logs and ordinary observation do not rotate algorithms.
   */
  async handleExposureEvent(event, { authorizeTransition } = {}) {
    if (!event || !ROTATION_TRIGGERS.has(event.kind) || event.severity !== "critical") {
      return Object.freeze({ rotated: false, reason: "event-does-not-meet-rotation-policy" });
    }
    if (typeof authorizeTransition !== "function") throw new TypeError("A policy-authority transition callback is required");
    const now = this.now();
    if (!event.eventId || typeof event.eventId !== "string" || event.eventId.length > 256) throw new Error("Invalid exposure event id");
    if (this.#seenEvents.has(event.eventId)) throw new Error("Exposure event replay rejected");
    if (this.#seenEvents.size >= MAX_EVENTS) throw new Error("Exposure replay ledger capacity reached");
    if (!Number.isFinite(event.observedAt) || Math.abs(now - event.observedAt) > MAX_CLOCK_SKEW_MS) throw new Error("Exposure event timestamp outside policy");
    if (!HEX_256.test(event.evidenceDigestHex || "")) throw new Error("Exposure event requires a SHA-256 evidence digest");
    const observer = this.#observers.get(event.observerFingerprint);
    if (!observer || fingerprint(observer) !== event.observerFingerprint || !verifyRecord(event, observer)) {
      throw new Error("Exposure observer signature invalid or not enrolled");
    }
    this.#seenEvents.set(event.eventId, now);
    if (this.#seenEvents.size > MAX_EVENTS) this.#seenEvents.delete(this.#seenEvents.keys().next().value);

    const target = this.#nextAvailableProfile();
    if (!target) {
      return Object.freeze({ rotated: false, reason: "no-prequalified-alternate-profile", currentProfile: this.#profile.id, eventId: event.eventId });
    }
    const proposal = Object.freeze({
      version: TRANSITION_VERSION,
      previousEpoch: this.#epoch,
      nextEpoch: this.#epoch + 1,
      fromProfile: this.#profile.id,
      toProfile: target.id,
      trigger: event.kind,
      eventId: event.eventId,
      evidenceDigestHex: event.evidenceDigestHex,
      issuedAt: now,
      expiresAt: now + 30_000,
      nonceHex: randomBytes(16).toString("hex")
    });
    const envelope = await authorizeTransition(proposal);
    const result = await this.applyTransition(envelope);
    return Object.freeze({ rotated: true, eventId: event.eventId, proposal, profileId: result.to, epoch: result.epoch });
  }
}

export function otiAlgorithmFingerprint(profileId) {
  const profile = PROFILE_BY_ID.get(profileId);
  if (!profile) throw new TypeError("Unknown OTI algorithm profile");
  return createHash("sha256").update(canonical(profile)).digest("hex");
}


/** Wrap a live QRC-01 session as a profile adapter; it does not create new crypto. */
export function createOtiQrcAdapter(session, validation) {
  if (!isOtiQuantumSession(session) || session.suite !== "OTI-HYBRID-MLKEM768-X25519-MLDSA65-AES256GCM-SHA384") {
    throw new TypeError("A live OTI-QRC-01 cryptographic session is required");
  }
  return Object.freeze({
    profileId: "OTI-QRC-01",
    validation,
    seal: (payload, aad) => session.seal(payload, aad),
    open: frame => session.open(frame),
    activate: () => true,
    deactivate: () => true,
    close: () => session.close()
  });
}

/** Sign a policy transition using an operator-enrolled ML-DSA-65 authority key. */
export function signOtiAlgorithmTransition(proposal, authorityIdentity) {
  if (authorityIdentity?.algorithm !== "ML-DSA-65" || !authorityIdentity.privateKey || !authorityIdentity.publicKey) {
    throw new TypeError("An enrolled ML-DSA-65 authority identity is required");
  }
  const fields = { ...proposal, authorityFingerprint: fingerprint(authorityIdentity.publicKey) };
  return Object.freeze({
    ...fields,
    signatureHex: signSignature(null, Buffer.from(canonical(fields)), authorityIdentity.privateKey).toString("hex")
  });
}

/** Sign a high-confidence exposure record from an enrolled security observer. */
export function signOtiExposureEvent(event, observerIdentity) {
  if (observerIdentity?.algorithm !== "ML-DSA-65" || !observerIdentity.privateKey || !observerIdentity.publicKey) {
    throw new TypeError("An enrolled ML-DSA-65 observer identity is required");
  }
  const fields = { ...event, observerFingerprint: fingerprint(observerIdentity.publicKey) };
  return Object.freeze({
    ...fields,
    signatureHex: signSignature(null, Buffer.from(canonical(fields)), observerIdentity.privateKey).toString("hex")
  });
}

/** Sign an independent adapter-validation attestation with an enrolled ML-DSA-65 authority. */
export function signOtiAdapterValidation(profileId, { evidenceDigestHex, issuedAt = Date.now(), expiresAt } = {}, authorityIdentity) {
  if (!PROFILE_BY_ID.has(profileId)) throw new TypeError("Unknown OTI profile");
  if (authorityIdentity?.algorithm !== "ML-DSA-65" || !authorityIdentity.privateKey || !authorityIdentity.publicKey) {
    throw new TypeError("An enrolled ML-DSA-65 validation authority is required");
  }
  if (!HEX_256.test(evidenceDigestHex || "") || !Number.isFinite(expiresAt) || expiresAt <= issuedAt) {
    throw new TypeError("Validation evidence digest and bounded validity window are required");
  }
  const fields = {
    profileId,
    profileFingerprint: otiAlgorithmFingerprint(profileId),
    evidenceDigestHex,
    status: "passed",
    issuedAt,
    expiresAt,
    authorityFingerprint: fingerprint(authorityIdentity.publicKey)
  };
  return Object.freeze({
    ...fields,
    signatureHex: signSignature(null, Buffer.from(canonical(fields)), authorityIdentity.privateKey).toString("hex")
  });
}
