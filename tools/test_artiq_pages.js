"use strict";
// Validates the GitHub Pages artifact layout and retained ARTIQ route structure.
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const required = [
  "artiq/studios.html",
  "artiq/live-studio.html",
  "artiq/creator.html",
  "artiq/ink-studio.html",
  "artiq/4d-topology-lab.html",
  "artiq/creator.js",\n  "artiq/design-prompt-tools.js",
  "artiq/ink-studio.js",
  "artiq/ink-prompt-tools.js",
  "artiq/mesh-studio-tools.js",
  "artiq/project-bridge.js",
  "artiq/topology-4d.js"
];
for (const file of required) {
  if (!fs.existsSync(path.join(root, file))) {
    throw new Error("GitHub Pages payload missing required file: " + file);
  }
}
const hub = fs.readFileSync(path.join(root, "artiq/studios.html"), "utf8");
for (const entry of ["live-studio.html", "creator.html", "ink-studio.html", "4d-topology-lab.html"]) {
  if (!hub.includes(entry)) throw new Error("Studio hub does not link to " + entry);
}
console.log("GitHub Pages payload validated; relative /artiq/ studio routes are preserved.");
