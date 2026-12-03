# CANIS PET Studio

## Registry update

The additive capability registry is `canis/pets/pet_capabilities.json`. It combines the 38 canonical Genesis 38 entries with the three existing CANIS originals (YARO-0001, CANIS-ORIG-0001, CANIS-ORIG-0002). It preserves Genesis source IDs, seeds, families, specialties, homes, traits, wisdom and history. Proposed roles and capability tags are additive and do not overwrite source data.

## Three spaces

- `pet_garden`: companion discovery, profiles, collaboration and promotion.
- `atelier`: painting, illustration, composition and visual exploration.
- `forge`: 3D design, material planning, geometry and fabrication preparation.

## Prompt-scoped PET collaboration

PET collaboration is activated by relevance to the current user prompt. Select only the smallest useful team, assign each PET a distinct task based on its canonical specialty and additive role, and complete the work in the active request. Do not claim that PETs continue processing between prompts or after the response. No persistent background workers are implemented by this registry or plugin.

## Deep edits

The private CANIS PET Studio plugin (ID `plugins_6b11022145788191bccdc2a932d7b952`, version 0.1.0) provides the deep-edit workflow instructions. Deep edits must read the current registry, propose explicit before/after changes, preserve source fields, validate IDs/schema/workspace tags, use a feature branch, and run tests. The plugin is private and created; it is not proof of a connected remote API or an active background service.

## Capability boundaries

Every PET is prompt-scoped. External actions, autonomous actions, persistent memory, analytics and external-device permissions remain disabled. A registry role is descriptive metadata, not a runtime grant. Consequential actions require explicit user approval.

## Verification

- Expected total: 41 PET profiles (38 Genesis + 3 CANIS originals).
- IDs must be unique.
- Every profile must have role, capabilities, spaces and prompt-scoped execution metadata.
- Source Genesis specialties remain unchanged.
