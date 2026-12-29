import { createHash } from "node:crypto";
import { mkdir, open, readdir, readFile, rm } from "node:fs/promises";
import path from "node:path";

const stable = value => {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number" && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
  if (value && Object.getPrototypeOf(value) === Object.prototype) return "{" + Object.keys(value).sort().map(k => JSON.stringify(k) + ":" + stable(value[k])).join(",") + "}";
  throw new TypeError("Receipt payload must contain JSON-safe values");
};
const hash = value => createHash("sha256").update(stable(value)).digest("hex");
const filename = sequence => String(sequence).padStart(12, "0") + ".json";

async function readLedger(root) {
  const names = (await readdir(root)).filter(name => /^\d{12}\.json$/.test(name)).sort();
  const records = [];
  let previous = "GENESIS";
  for (let index = 0; index < names.length; index++) {
    const expected = index + 1;
    if (names[index] !== filename(expected)) throw new Error("Receipt sequence gap or unexpected file: " + names[index]);
    const record = JSON.parse(await readFile(path.join(root, names[index]), "utf8"));
    const { receiptHash, ...body } = record;
    if (body.sequence !== expected || body.previousHash !== previous || hash(body) !== receiptHash) throw new Error("Receipt chain integrity failure at sequence " + expected);
    records.push(record);
    previous = receiptHash;
  }
  return records;
}

async function acquireLock(dir) {
  const lock = path.join(dir, ".append.lock");
  for (let attempt = 0; attempt < 150; attempt++) {
    try { await mkdir(lock, { mode: 0o700 }); return lock; }
    catch (error) {
      if (error.code !== "EEXIST") throw error;
      await new Promise(resolve => setTimeout(resolve, 20));
    }
  }
  throw new Error("Receipt ledger is locked; inspect the lock owner and recover explicitly");
}

/** Append an immutable receipt. An exclusive directory lock serializes writers; stale locks fail closed. */
export async function appendReceipt({ root, type, subject, actor, evidenceRefs = [], payloadDigest = null, timestamp = new Date().toISOString() } = {}) {
  if (typeof root !== "string" || !root.trim()) throw new TypeError("Receipt root is required");
  if (typeof type !== "string" || !type.trim() || typeof subject !== "string" || !subject.trim() || typeof actor !== "string" || !actor.trim()) throw new TypeError("Receipt type, subject and actor are required");
  if (!Array.isArray(evidenceRefs) || evidenceRefs.some(ref => typeof ref !== "string" || !ref.trim())) throw new TypeError("Evidence references must be non-empty strings");
  if (payloadDigest !== null && (typeof payloadDigest !== "string" || !/^[a-f0-9]{64}$/i.test(payloadDigest))) throw new TypeError("payloadDigest must be SHA-256 or null");
  const dir = path.resolve(root);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const lock = await acquireLock(dir);
  try {
    const records = await readLedger(dir);
    const previousHash = records.at(-1)?.receiptHash ?? "GENESIS";
    const body = { schema: "7og-receipt/v1", sequence: records.length + 1, timestamp, type, subject, actor, evidenceRefs: [...evidenceRefs], payloadDigest, previousHash };
    const receiptHash = hash(body);
    const record = { ...body, receiptHash };
    const handle = await open(path.join(dir, filename(body.sequence)), "wx", 0o600);
    try { await handle.writeFile(JSON.stringify(record) + "\n", "utf8"); await handle.sync(); }
    finally { await handle.close(); }
    const directory = await open(dir, "r");
    try { await directory.sync(); } finally { await directory.close(); }
    return Object.freeze(record);
  } finally {
    await rm(lock, { recursive: false, force: true });
  }
}

export async function verifyReceiptLedger(root) {
  if (typeof root !== "string" || !root.trim()) throw new TypeError("Receipt root is required");
  const dir = path.resolve(root);
  let records;
  try { records = await readLedger(dir); }
  catch (error) { if (error.code === "ENOENT") return { valid: true, count: 0, head: "GENESIS" }; throw error; }
  return Object.freeze({ valid: true, count: records.length, head: records.at(-1)?.receiptHash ?? "GENESIS", records: Object.freeze(records) });
}
