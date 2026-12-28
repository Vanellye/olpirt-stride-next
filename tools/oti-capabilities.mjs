import { generateKeyPairSync, getCiphers, hkdfSync } from "node:crypto";

const KEY_ALGORITHMS = ["x25519", "x448", "ml-kem-768", "ml-kem-1024", "ml-dsa-65", "ml-dsa-87", "slh-dsa-sha2-128s", "slh-dsa-sha2-256s"];
const CIPHERS = ["aes-256-gcm", "chacha20-poly1305"];

function probeKeyAlgorithm(algorithm) {
  try {
    const pair = generateKeyPairSync(algorithm);
    return {
      available: true,
      publicKeyType: pair.publicKey.asymmetricKeyType,
      privateKeyType: pair.privateKey.asymmetricKeyType
    };
  } catch (error) {
    return { available: false, reason: error.code || error.name || "unsupported" };
  }
}

export function inspectOtiCryptoCapabilities() {
  const availableCiphers = new Set(getCiphers().map(name => name.toLowerCase()));
  const keyAlgorithms = Object.fromEntries(KEY_ALGORITHMS.map(name => [name, probeKeyAlgorithm(name)]));
  const ciphers = Object.fromEntries(CIPHERS.map(name => [name, availableCiphers.has(name)]));
  let hkdfSha384 = false;
  let hkdfSha512 = false;
  try { hkdfSync("sha384", Buffer.alloc(32), Buffer.alloc(16), Buffer.from("oti-capability-probe"), 32); hkdfSha384 = true; } catch {}
  try { hkdfSync("sha512", Buffer.alloc(32), Buffer.alloc(16), Buffer.from("oti-capability-probe"), 32); hkdfSha512 = true; } catch {}
  return Object.freeze({
    node: process.version,
    platform: process.platform,
    architecture: process.arch,
    keyAlgorithms,
    ciphers,
    hkdf: { "sha384": hkdfSha384, "sha512": hkdfSha512 },
    note: "Capability probes do not certify side-channel resistance, interoperability, or production readiness."
  });
}
