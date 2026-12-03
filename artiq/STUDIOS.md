# ARTIQ Studio Nexus

Open `studios.html` as the unified HTML entry point. It links to and embeds the existing Infinite Atelier and Dimensional Ink Studio.

## Included studios
- `creator.html` — parametric art and procedural audio; local project JSON, PNG/SVG and WAV exports.
- `ink-studio.html` + `ink-studio.js` — WebGL scene and texture painting, eight brushes, 1D–4D visual modes, PNG/JSON export, scene import and undo.

## Run locally
Serve the repository root over HTTP (for example, `npx serve .`) and open `/artiq/studios.html`. WebGL may be unavailable when opening the page directly from a `file://` URL; use a local HTTP server or the hosted preview.

## Boundaries
The 3D room layers and 4D fold mode are visual, classical rendering effects. They are not a physical higher-dimensional simulator, a CAD system, or a topological proof. Browser/device compatibility and precision picking should be checked on target devices before release.
