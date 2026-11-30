# Genesis 38 intake verification

- Source archive: Genesis38-source.zip
- Source registry: genesis-registry.json
- Registry SHA-256: 32e2c4903b44293ffb36f15b951de11f129c61e676da87e6b63921341e205f6f
- Source-provided verification statement: PASS for 38 unique seeds and specialties, all 38 learning transitions, travel, undo, cooperation, rejected invalid actions, serialization and identity integrity.
- Independent rerun: `node test.js` passed in the review environment.
- Independently checked: 38 records; 38 unique IDs; 38 unique seeds; 38 unique specialties; trait keys and values are present; each record starts with wisdom 0 and empty history.
- Families: Lightkeepers 8; Architects 8; Archivists 8; Dreamers 7; Guardians 7.
- Source README explicitly says the browser UI has not been end-to-end tested and the conceptual adapters do not connect to external tools or provide tamper-proof cryptographic provenance.
- Status: imported as a source registry for human review. No companion is activated or registered as a live autonomous agent.
- Human approval: still required from an identified reviewer before any activation or capability grant. This automated source/test review is not represented as a human signature.

## Review checklist
- [x] Archive opened and source files enumerated
- [x] Included Node.js test rerun
- [x] Unique identities, seeds and specialties checked
- [x] Registry checksum recorded
- [x] Existing CANIS companion identities not overwritten
- [ ] Named human reviewer signs off on all 38 entries
- [ ] Browser UI end-to-end test
- [ ] Separate approval before any live registration or external capability
