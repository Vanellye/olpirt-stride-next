import test from "node:test";
import assert from "node:assert/strict";
import { inspectOtiCryptoCapabilities } from "./oti-capabilities.mjs";

test("capability report identifies runtime and every required primitive without claiming certification", () => {
  const report = inspectOtiCryptoCapabilities();
  assert.match(report.node, /^v\d+\./);
  assert.equal(typeof report.architecture, "string");
  for (const name of ["x25519", "x448", "ml-kem-768", "ml-kem-1024", "ml-dsa-65", "ml-dsa-87", "slh-dsa-sha2-128s", "slh-dsa-sha2-256s"]) {
    assert.equal(typeof report.keyAlgorithms[name].available, "boolean");
  }
  assert.equal(typeof report.ciphers["aes-256-gcm"], "boolean");
  assert.equal(typeof report.ciphers["chacha20-poly1305"], "boolean");
  assert.equal(typeof report.hkdf.sha384, "boolean");
  assert.equal(typeof report.hkdf.sha512, "boolean");
  assert.match(report.note, /do not certify/i);
});
