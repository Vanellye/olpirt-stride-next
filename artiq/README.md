# ARTIQ Creative Dimensions — v0.2

Seven phone-first creative spaces:
1. PET Garden — searchable PET registry, family filters and prompt-scoped profile cards.
2. Atelier — touch/mouse/stylus painting, three raster layers, undo, clear and PNG export.
3. FORGE — parametric concept geometry, SVG preview and Markdown fabrication brief.
4. Motion — keyframe-driven animation preview, selectable path and JSON recipe export.
5. Sound — user-triggered local oscillator synthesis, waveform/frequency/duration controls and recipe export.
6. Light — editable two-color gradient field, angle control, CSS palette export and copyable tokens.
7. Spatial — layered 2D projected primitives with SVG scene export.

## Run locally
Serve the repository root over HTTP, then open /artiq/. The PET registry is loaded from ../canis/pets/pet_capabilities.json. If it cannot be loaded, the three original CANIS companions appear as fallback.

## Save and privacy
The original project save remains local to the browser. Motion, sound, light and spatial exports are generated on-device. Sound is synthesized only after an explicit Play action; no microphone capture or network audio transfer is used.

## Current limits
- No cloud sync, shared editing, user accounts or server persistence.
- Atelier still has three raster layers; independent branch canvases, masks, pressure sensitivity and vector layers are not yet implemented.
- Motion preview is a local CSS animation and JSON recipe, not a full timeline renderer.
- Sound is a basic oscillator tone, not a multitrack DAW or audio recording system.
- Light is a visual gradient palette, not calibrated lighting control.
- Spatial is a 2D SVG projection, not a full 3D engine or CAD model.
- FORGE output is illustrative SVG and a concept brief, not validated CAD, mesh, G-code or manufacturing instructions.
- No physical machine control, quantum hardware, unattended agents or external PET API connection.

## Validation
Run `node --check artiq/studio.js`, `node --check artiq/dimensions.js` and `node tools/test_artiq_studio.js` from the repository root.
