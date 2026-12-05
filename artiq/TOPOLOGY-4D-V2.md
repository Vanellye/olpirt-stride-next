# ARTIQ 4D topology engine v2

The 4D engine is independent of the WebGL and Canvas renderers. Its source of truth is an oriented simplicial complex with four-coordinate vertices and oriented 4-simplex generators.

## Canonical tesseract

The default object is the Freudenthal triangulation of the unit 4-cube. It contains 16 vertices and 24 maximal 4-simplices. Its full simplicial f-vector is:

| Dimension | 0 | 1 | 2 | 3 | 4 |
|---|---:|---:|---:|---:|---:|
| Simplex count | 16 | 65 | 110 | 84 | 24 |

The Euler characteristic is 1, as expected for a 4-ball. Counts include the internal diagonals and faces introduced by the triangulation; they are not merely the 32 geometric cube edges and 24 square facets. The f-vector is independently corroborated by published Freudenthal-triangulation counts. See https://research-explorer.ista.ac.at/download/3256/4675/IST-2016-543-v1%2B1_2012-J-08-HierarchyCubeComplex.pdf.

## Engine guarantees and checks

- Every vertex has a unique stable ID and four finite coordinates.
- Every maximal cell contains five distinct, existing vertices and is checked for nonzero 4D volume.
- All faces of every dimension are derived from the maximal simplices and stored as canonical sorted vertex sets.
- Integer oriented simplex boundaries are checked through the chain identity ∂² = 0.
- Validation detects malformed cells, duplicate top simplices, degenerate 4-simplices, and stale derived face sets.
- All six independent coordinate-plane rotations are supported: XY, XZ, XW, YZ, YW and ZW.
- A W-hyperplane intersection is reconstructed as a 3D convex polytope and tetrahedralized for the renderer; the topology engine does not depend on the renderer.

The 4-simplex preset and the tesseract preset both expose their f-vector and Euler characteristic. The 4D lab can collect and restore its topology payload through the Studio Nexus message bridge.

## Shared project envelope

artiq.project/v2 stores three independent payload slots: Infinite Atelier, Dimensional Ink, and 4D topology. The hub collects each live editor state, packages them without flattening their native schemas, and restores each payload when its studio is opened. Merge rejects duplicate non-null studio slots rather than silently overwriting work. The 12 MB package limit is enforced by the bridge.

Run:

    node --check artiq/topology-4d.js
    node --check artiq/project-bridge.js
    node tools/test_artiq_topology.js
    node tools/test_artiq_project_bridge.js
    node tools/test_artiq_ink.js

The mathematical engine and browser contracts are covered by automated checks. Visual rendering, touch input, WebGL shader behavior, and large texture round-trips still require hands-on target-device verification.
