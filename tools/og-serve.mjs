import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const host = process.env.OG_HOST || "127.0.0.1";
const port = Number(process.env.OG_PORT || 8877);
const aliases = new Map([
  ["/", "/artiq/network.html"],
  ["/transient.html", "/artiq/transient.html"],
  ["/workroom", "/artiq/transient.html"],
  ["/workroom/", "/artiq/transient.html"],
  ["/oti", "/artiq/transient.html"],
  ["/oti/", "/artiq/transient.html"]
]);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp"
};
const securityHeaders = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
};

const server = createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { ...securityHeaders, Allow: "GET, HEAD" }).end("Method Not Allowed");
    return;
  }
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname); }
  catch { response.writeHead(400, securityHeaders).end("Bad Request"); return; }

  if (pathname === "/healthz") {
    const body = Buffer.from(JSON.stringify({ status: "ok", service: "7og-local-workroom", mode: "loopback-only", liveInternetService: false }));
    response.writeHead(200, { ...securityHeaders, "Content-Type": "application/json; charset=utf-8", "Content-Length": body.length });
    response.end(request.method === "HEAD" ? undefined : body);
    return;
  }

  pathname = aliases.get(pathname) || pathname;
  const target = resolve(root, "." + pathname);
  if (target !== root && !target.startsWith(root + sep)) {
    response.writeHead(403, { ...securityHeaders, "Content-Type": "text/plain; charset=utf-8" }).end("Forbidden");
    return;
  }
  try {
    const info = await stat(target);
    if (!info.isFile()) throw new Error("Not a file");
    const body = await readFile(target);
    response.writeHead(200, {
      ...securityHeaders,
      "Content-Type": types[extname(target).toLowerCase()] || "application/octet-stream",
      "Content-Length": body.length
    });
    response.end(request.method === "HEAD" ? undefined : body);
  } catch {
    const body = Buffer.from("Not Found: open /workroom or /artiq/transient.html for the OTI workroom.\n");
    response.writeHead(404, { ...securityHeaders, "Content-Type": "text/plain; charset=utf-8", "Content-Length": body.length });
    response.end(request.method === "HEAD" ? undefined : body);
  }
});

server.listen(port, host, () => {
  process.stdout.write("7'OG local workroom: http://" + host + ":" + port + "/\n");
  process.stdout.write("OTI workroom: http://" + host + ":" + port + "/workroom\n");
  process.stdout.write("Health check: http://" + host + ":" + port + "/healthz\n");
  process.stdout.write("Loopback-only server; no LAN exposure or ISP service is enabled.\n");
});
server.on("error", error => {
  process.stderr.write("7'OG server error: " + error.message + "\n");
  process.exitCode = 1;
});
