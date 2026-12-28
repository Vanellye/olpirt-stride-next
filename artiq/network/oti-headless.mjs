import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { OTI_ALGORITHM_PROFILES } from "./oti-algorithm-switcher.mjs";

const LOOPBACK = new Set(["127.0.0.1", "::1", "localhost"]);
const json = (response, status, value) => {
  if (response.destroyed || response.writableEnded) return;
  const body = Buffer.from(JSON.stringify(value));
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": body.length,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'"
  });
  response.end(body);
};
const authorized = (request, expected) => {
  const header = request.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return false;
  const supplied = Buffer.from(header.slice(7));
  const target = Buffer.from(expected);
  return supplied.length === target.length && timingSafeEqual(supplied, target);
};

/** Local-only, read-only OTI control API. No peer, key, radio or forwarding mutations. */
export function createOtiHeadlessServer({ token, host = "127.0.0.1", port = 8878, getRuntimeState } = {}) {
  if (typeof token !== "string" || Buffer.byteLength(token, "utf8") < 32) throw new TypeError("OTI_API_TOKEN must contain at least 32 bytes");
  if (!LOOPBACK.has(host)) throw new Error("OTI headless API may bind only to loopback");
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new RangeError("Invalid OTI API port");
  if (getRuntimeState !== undefined && typeof getRuntimeState !== "function") throw new TypeError("getRuntimeState must be a function");

  const server = createServer(async (request, response) => {
    let pathname;
    try { pathname = new URL(request.url || "/", "http://127.0.0.1").pathname; }
    catch { json(response, 400, { error: "bad_request" }); return; }

    if (request.method !== "GET") {
      response.setHeader("Allow", "GET");
      json(response, 405, { error: "method_not_allowed" });
      return;
    }
    if (pathname === "/healthz") {
      json(response, 200, { status: "ok", service: "oti-headless", bind: "loopback", internetService: false });
      return;
    }
    if (!authorized(request, token)) {
      json(response, 401, { error: "unauthorized" });
      return;
    }
    if (pathname === "/v1/status") {
      try {
        const runtime = getRuntimeState ? await getRuntimeState() : null;
        json(response, 200, {
          service: "oti-headless", mode: "local-control-plane",
          internetService: false, browserRequired: false,
          runtime: runtime || {
            state: "control-plane-only", activeProfile: null, activePeerSessions: 0,
            detail: "No peer session or validated profile adapter is activated by this control API."
          }
        });
      } catch {
        json(response, 503, { error: "runtime_state_unavailable" });
      }
      return;
    }
    if (pathname === "/v1/profiles") {
      json(response, 200, {
        semanticContract: "oti-envelope-v1",
        profiles: OTI_ALGORITHM_PROFILES.map(profile => ({
          id: profile.id, name: profile.name, kem: profile.kem,
          signatures: profile.signatures, aead: profile.aead, kdf: profile.kdf,
          strengthTier: profile.strengthTier, runtime: profile.runtime,
          activation: profile.runtime === "existing-qrc-adapter" ? "session-required" : "not-implemented"
        }))
      });
      return;
    }
    json(response, 404, { error: "not_found" });
  });
  server.maxHeadersCount = 32;
  server.headersTimeout = 10_000;
  server.requestTimeout = 15_000;
  server.keepAliveTimeout = 5_000;
  return server;
}
