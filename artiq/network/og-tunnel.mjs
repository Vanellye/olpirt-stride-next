const PROTOCOL = "7og-tunnel/0.1";
const SUITE = "ECDH-P256/HKDF-SHA256/AES-256-GCM";
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const cryptoApi = () => {
  const api = globalThis.crypto;
  if (!api?.subtle || !api?.getRandomValues) throw new Error("Web Crypto is unavailable; use HTTPS or localhost");
  return api;
};
const toBase64 = bytes => {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  if (typeof btoa === "function") return btoa(binary);
  return Buffer.from(bytes).toString("base64");
};
const fromBase64 = value => {
  if (typeof value !== "string" || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
    throw new TypeError("Invalid base64 tunnel field");
  }
  if (typeof Buffer !== "undefined") {
    const bytes = Buffer.from(value, "base64");
    if (bytes.toString("base64") !== value) throw new TypeError("Non-canonical base64 tunnel field");
    return new Uint8Array(bytes);
  }
  if (typeof atob === "function") return Uint8Array.from(atob(value), char => char.charCodeAt(0));
  throw new Error("No supported base64 decoder is available");
};
const makeIv = (prefix, sequence) => {
  const iv = new Uint8Array(12);
  iv.set(prefix, 0);
  new DataView(iv.buffer).setBigUint64(4, sequence, false);
  return iv;
};
async function derive(shared, salt, label, subtle) {
  const material = await subtle.importKey("raw", shared, "HKDF", false, ["deriveKey"]);
  return subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt, info: encoder.encode(PROTOCOL + ":" + label) },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}
function session(txKey, rxKey, role, api) {
  const txPrefix = api.getRandomValues(new Uint8Array(4));
  let sent = 0n;
  let received = -1n;
  let closed = false;
  return Object.freeze({
    role,
    async seal(value) {
      if (closed) throw new Error("Tunnel session is closed");
      const bytes = typeof value === "string" ? encoder.encode(value) : value;
      if (!(bytes instanceof Uint8Array)) throw new TypeError("Tunnel payload must be text or Uint8Array");
      if (sent >= 0xffffffffffffffffn) throw new Error("Tunnel sequence exhausted");
      const sequence = ++sent;
      const iv = makeIv(txPrefix, sequence);
      const ciphertext = await api.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: encoder.encode(PROTOCOL), tagLength: 128 },
        txKey,
        bytes
      );
      return Object.freeze({ protocol: PROTOCOL, sequence: sequence.toString(), iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(ciphertext)) });
    },
    async open(envelope) {
      if (closed) throw new Error("Tunnel session is closed");
      if (envelope?.protocol !== PROTOCOL) throw new Error("Unsupported tunnel envelope");
      const sequence = BigInt(envelope.sequence);
      if (sequence <= received || sequence < 1n || sequence > 0xffffffffffffffffn) throw new Error("Replay or invalid sequence rejected");
      const iv = fromBase64(envelope.iv);
      if (iv.length !== 12 || new DataView(iv.buffer, iv.byteOffset, iv.byteLength).getBigUint64(4, false) !== sequence) {
        throw new Error("Tunnel nonce/sequence mismatch");
      }
      const plain = await api.subtle.decrypt(
        { name: "AES-GCM", iv, additionalData: encoder.encode(PROTOCOL), tagLength: 128 },
        rxKey,
        fromBase64(envelope.ciphertext)
      );
      received = sequence;
      return decoder.decode(plain);
    },
    close() { closed = true; }
  });
}

export async function createInitiator() {
  const api = cryptoApi();
  const pair = await api.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const publicKey = new Uint8Array(await api.subtle.exportKey("raw", pair.publicKey));
  const salt = api.getRandomValues(new Uint8Array(16));
  return Object.freeze({
    offer: Object.freeze({ protocol: PROTOCOL, suite: SUITE, publicKey: toBase64(publicKey), salt: toBase64(salt) }),
    async complete(answer) {
      if (answer?.protocol !== PROTOCOL || answer?.suite !== SUITE) throw new Error("Tunnel negotiation mismatch");
      const remote = await api.subtle.importKey("raw", fromBase64(answer.publicKey), { name: "ECDH", namedCurve: "P-256" }, false, []);
      const shared = await api.subtle.deriveBits({ name: "ECDH", public: remote }, pair.privateKey, 256);
      const saltBytes = fromBase64(salt);
      const tx = await derive(shared, saltBytes, "initiator-to-responder", api.subtle);
      const rx = await derive(shared, saltBytes, "responder-to-initiator", api.subtle);
      return session(tx, rx, "initiator", api);
    }
  });
}

export async function acceptOffer(offer) {
  const api = cryptoApi();
  if (offer?.protocol !== PROTOCOL || offer?.suite !== SUITE) throw new Error("Unsupported tunnel offer");
  const pair = await api.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const remote = await api.subtle.importKey("raw", fromBase64(offer.publicKey), { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = await api.subtle.deriveBits({ name: "ECDH", public: remote }, pair.privateKey, 256);
  const salt = fromBase64(offer.salt);
  const tx = await derive(shared, salt, "responder-to-initiator", api.subtle);
  const rx = await derive(shared, salt, "initiator-to-responder", api.subtle);
  const publicKey = new Uint8Array(await api.subtle.exportKey("raw", pair.publicKey));
  return Object.freeze({
    answer: Object.freeze({ protocol: PROTOCOL, suite: SUITE, publicKey: toBase64(publicKey) }),
    session: session(tx, rx, "responder", api)
  });
}
