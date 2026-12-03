# ARTIQ 4D topology and unified project interchange

`topology-4d.js` implements a renderer-independent 4D simplicial complex. The default tesseract uses Freudenthal triangulation: 16 vertices and 24 oriented 4-simplices. Lower-dimensional simplex sets are derived from the triangulation. Oriented simplex boundary maps use integer coefficients, and validation checks the chain identity ∂² = 0.

`4d-topology-lab.html` provides tesseract and regular 4-simplex presets, coordinate-plane rotations, 3D hyperplane slicing, orbit interaction, live topology counts, validation, and JSON export. The rendered view is a 3D cross-section of a 4D complex, not a direct display of a fourth spatial axis.

`project-v1.schema.json` and `project-bridge.js` define a versioned package envelope for native Infinite Atelier, Dimensional Ink, and 4D topology documents. Native studio payloads are preserved independently; the bridge validates package shape and 4D topology and enforces a 12 MB limit.

Run `node tools/test_artiq_topology.js` for combinatorial engine checks. Browser/device interaction still requires hands-on testing.