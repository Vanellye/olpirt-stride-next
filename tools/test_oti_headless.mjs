import test from "node:test";
import assert from "node:assert/strict";
import { createOtiHeadlessServer } from "../artiq/network/oti-headless.mjs";

const TOKEN = "test-token-".padEnd(40, "x");
async function withServer(fn, options = {}) {
  const server = createOtiHeadlessServer({ token: TOKEN, port: 0, ...options });
  await new Promise((resolve, reject) => server.listen(0, "127.0.0.1", resolve).once("error", reject));
  const address = server.address();
  try { await fn("http://127.0.0.1:" + address.port); }
  finally { await new Promise(resolve => server.close(resolve)); }
}

test("health is local-service status and does not claim internet connectivity", async () => {
  await withServer(async base => {
    const response = await fetch(base + "/healthz");
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.service, "oti-headless");
    assert.equal(body.internetService, false);
  });
});

test("status and profile catalogue require bearer authentication", async () => {
  await withServer(async base => {
    assert.equal((await fetch(base + "/v1/status")).status, 401);
    const status = await fetch(base + "/v1/status", { headers: { Authorization: "Bearer " + TOKEN } });
    assert.equal(status.status, 200);
    assert.equal((await status.json()).runtime.state, "control-plane-only");
    const profiles = await fetch(base + "/v1/profiles", { headers: { Authorization: "Bearer " + TOKEN } });
    const body = await profiles.json();
    assert.equal(body.profiles.length, 11);
    assert.equal(body.profiles.filter(p => p.activation === "not-implemented").length, 10);
  });
});

test("API rejects non-GET methods and non-loopback binds", async () => {
  await withServer(async base => {
    const response = await fetch(base + "/v1/status", { method: "POST" });
    assert.equal(response.status, 405);
  });
  assert.throws(() => createOtiHeadlessServer({ token: TOKEN, host: "0.0.0.0" }), /loopback/);
});

test("API refuses short bearer secrets", () => {
  assert.throws(() => createOtiHeadlessServer({ token: "short" }), /32 characters/);
});
