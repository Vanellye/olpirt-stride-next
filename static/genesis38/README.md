# Genesis 38 Static Edition

Serve this folder from a static host. The page loads the canonical registry from `../../canis/pets/genesis38/registry.json`. It provides search, family and habitat filters, profile inspection, registry validation, JSON export, and browser-local reflection progress. It does not connect to ChatGPT account settings or external services. Local storage is optional and browser-origin scoped.

Validation: `node --check app.js`. The original supplied archive's Node.js simulation test passed separately: 38 identities, 14 rounds, 526 simulated events, undo and serialization.
