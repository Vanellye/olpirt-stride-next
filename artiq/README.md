# ARTIQ Creative Dimensions — v0.1

Three phone-first spaces:
- PET Garden: searchable PET registry, family filters and profile cards.
- Atelier: touch/mouse/stylus painting, three raster layers, undo, clear, PNG export and named alternate branches.
- FORGE: parametric concept geometry, SVG preview export and Markdown fabrication brief export.

## Run locally
Serve the repository root over HTTP with Python's static server, then open /artiq/. The PET registry is loaded from ../canis/pets/pet_capabilities.json. Opening the page as a file may block fetch; the app then shows the three original CANIS companions as a fallback.

## Current limits
- Local save uses browser localStorage; it is not cloud sync.
- Canvas has no pressure sensitivity, masks, vector layers or collaboration service yet.
- Alternate branches are labels, not independent duplicated canvases.
- FORGE geometry is illustrative SVG, not CAD, a validated mesh or manufacturing instructions.
- No machine control, quantum hardware, unattended agents or external PET API connection.
- PET role metadata does not itself implement every specialist function.

## Validation
Run node tools/test_artiq_studio.js from the repository root.