import { createHash, createPublicKey, verify as verifySignature } from "node:crypto";
import { mkdir, open, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { appendReceipt } from "./persistent-receipts.mjs";

const stable = value => {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number" && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + stable(value[key])).join(",") + "}";
  }
  throw new TypeError("Manifest contains a non-JSON or non-finite value");
};
const digest = value => createHash("sha256").update(stable(value)).digest("hex");
const ID = /^[a-z0-9][a-z0-9._-]{1,95}$/;
const FORBIDDEN = new Set(["process.exec", "shell.exec", "filesystem.root", "network.raw", "device.root", "credential.export"]);

function validateManifest(manifest) {
  if (!manifest || manifest.schema !== "7og-adapter-manifest/v1") throw new TypeError("Unsupported adapter manifest");
  if (!ID.test(manifest.adapterId || "") || !/^\d+\.\d+\.\d+(?:[-+][a-zA-Z0-9.-]+)?$/.test(manifest.version || "")) throw new TypeError("Invalid adapter identity or version");
  if (!Array.isArray(manifest.capabilities) || !manifest.capabilities.length) throw new TypeError("Explicit capabilities are required");
  if (manifest.capabilities.some(cap => typeof cap !== "string" || !ID.test(cap.replaceAll(":", ".")) || cap.includes("*") || FORBIDDEN.has(cap))) throw new TypeError("Capability is malformed, wildcarded, or forbidden");
  if (!manifest.inputSchemas || !Array.isArray(manifest.inputSchemas) || !manifest.outputSchemas || !Array.isArray(manifest.outputSchemas)) throw new TypeError("Input and output schema versions are required");
  if (!manifest.resourceLimits || !Number.isSafeInteger(manifest.resourceLimits.timeoutMs) || manifest.resourceLimits.timeoutMs < 1 || manifest.resourceLimits.timeoutMs > 300000 || !Number.isSafeInteger(manifest.resourceLimits.maxMemoryMb) || manifest.resourceLimits.maxMemoryMb < 1 || manifest.resourceLimits.maxMemoryMb > 4096) throw new TypeError("Bounded timeout and memory limits are required");
  if (manifest.networkAccess !== "none" && manifest.networkAccess !== "declared-endpoints") throw new TypeError("Network access must be explicitly bounded");
  if (!["public", "internal", "confidential", "restricted"].includes(manifest.dataClass)) throw new TypeError("A valid data classification is required");
  if (typeof manifest.artifactSha256 !== "string" || !/^[a-f0-9]{64}$/i.test(manifest.artifactSha256)) throw new TypeError("A SHA-256 artifact digest is required");
  return manifest;
}

/** Verify an operator-signed manifest. Verification does not activate or execute the adapter. */
export function verifyAdapterManifest(envelope, trustedIssuers = {}) {
  if (!envelope || typeof envelope.issuer !== "string" || envelope.algorithm !== "Ed25519" || typeof envelope.signature !== "string") {
    return { accepted: false, reason: "missing-signed-envelope" };
  }
  let manifest;
  try { manifest = validateManifest(envelope.manifest); }
  catch (error) { return { accepted: false, reason: "invalid-manifest", detail: error.message }; }
  const trust = trustedIssuers[envelope.issuer];
  if (!trust || trust.authorized !== true || !Array.isArray(trust.scopes) || !trust.scopes.includes("7og-adapter:register") || typeof trust.publicKey !== "string") {
    return { accepted: false, reason: "issuer-not-authorized" };
  }
  try {
    const key = createPublicKey(trust.publicKey);
    if (key.asymmetricKeyType !== "ed25519" || !verifySignature(null, Buffer.from(stable(manifest)), key, Buffer.from(envelope.signature, "base64"))) {
      return { accepted: false, reason: "signature-invalid" };
    }
  } catch { return { accepted: false, reason: "signature-invalid" }; }
  return Object.freeze({ accepted: true, adapterId: manifest.adapterId, version: manifest.version, manifestDigest: digest(manifest), issuer: envelope.issuer, state: "verified-disabled", activationPermitted: false });
}

/** Persist only verified signed envelopes as immutable files; registration never starts an adapter. */
export async function registerAdapterManifest({ root, envelope, trustedIssuers = {} } = {}) {
  if (typeof root !== "string" || !root.trim()) throw new TypeError("Registry root is required");
  const result = verifyAdapterManifest(envelope, trustedIssuers);
  if (!result.accepted) return result;
  const dir = path.resolve(root);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const name = result.adapterId + "--" + result.version.replaceAll("/", "_") + ".json";
  const target = path.join(dir, name);
  const handle = await open(target, "wx", 0o600).catch(error => {
    if (error.code === "EEXIST") return null;
    throw error;
  });
  if (!handle) return { accepted: false, reason: "version-already-registered" };
  try {
    await handle.writeFile(JSON.stringify(envelope) + "\n", "utf8");
    await handle.sync();
  } finally { await handle.close(); }
  let receipt;
  try {
    receipt = await appendReceipt({ root: path.join(dir, "receipts"), type: "adapter-registered-disabled", subject: result.adapterId + "@" + result.version, actor: envelope.issuer, evidenceRefs: ["manifest-sha256:" + result.manifestDigest], payloadDigest: result.manifestDigest });
  } catch (error) {
    return Object.freeze({ ...result, state: "verified-disabled-receipt-pending", registryPath: name, receiptError: error.message, activationPermitted: false });
  }
  return Object.freeze({ ...result, state: "verified-disabled", registryPath: name, receiptSequence: receipt.sequence, receiptHash: receipt.receiptHash });
}

export async function loadAdapterRegistry({ root, trustedIssuers = {} } = {}) {
  if (typeof root !== "string" || !root.trim()) throw new TypeError("Registry root is required");
  const dir = path.resolve(root);
  let names;
  try { names = (await readdir(dir)).filter(name => name.endsWith(".json")).sort(); }
  catch (error) { if (error.code === "ENOENT") return []; throw error; }
  const entries = [];
  for (const name of names) {
    const envelope = JSON.parse(await readFile(path.join(dir, name), "utf8"));
    entries.push(Object.freeze({ file: name, ...verifyAdapterManifest(envelope, trustedIssuers) }));
  }
  return entries;
}

export function adapterManifestDigest(manifest) {
  validateManifest(manifest);
  return digest(manifest);
}
