import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const port = 20000 + Math.floor(Math.random() * 20000);
const origin = `http://127.0.0.1:${port}`;

test("local workroom server exposes stable OTI routes and explicit health state", async t => {
  const child = spawn(process.execPath, ["tools/og-serve.mjs"], {
    cwd: root,
    env: { ...process.env, OG_HOST: "127.0.0.1", OG_PORT: String(port) },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", chunk => { stderr += chunk; });
  t.after(() => { if (!child.killed) child.kill("SIGTERM"); });

  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (child.exitCode !== null) break;
    try {
      const response = await fetch(origin + "/healthz");
      if (response.ok) { ready = true; break; }
    } catch {}
    await delay(50);
  }
  assert.equal(ready, true, "server did not become ready: " + stderr);

  const health = await fetch(origin + "/healthz");
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), {
    status: "ok",
    service: "7og-local-workroom",
    mode: "loopback-only",
    liveInternetService: false
  });

  for (const path of ["/workroom", "/workroom/", "/oti", "/transient.html", "/artiq/transient.html"]) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200, path + " should resolve");
    assert.match(response.headers.get("content-type") || "", /text\/html/);
    assert.match(await response.text(), /7'OG · Transient Internet/);
  }

  const missing = await fetch(origin + "/does-not-exist");
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /open \/workroom/);
  const rejected = await fetch(origin + "/workroom", { method: "POST" });
  assert.equal(rejected.status, 405);
  assert.equal(rejected.headers.get("x-content-type-options"), "nosniff");
});

test("Vercel entry redirects resolve the OTI workroom from either project root", async () => {
  const rootConfig = JSON.parse(await readFile(resolve(root, "vercel.json"), "utf8"));
  const artiqConfig = JSON.parse(await readFile(resolve(root, "artiq/vercel.json"), "utf8"));
  for (const source of ["/workroom", "/workroom/", "/oti", "/oti/"]) {
    assert.equal(rootConfig.redirects.find(route => route.source === source)?.destination, "/artiq/transient.html");
    assert.equal(artiqConfig.redirects.find(route => route.source === source)?.destination, "/transient.html");
  }
});
