# OG Ablation Specification v1

Status: implementation baseline; not yet a complete reverse-engineering system.

## Definition
Ablation is evidence-led dependency and capability isolation. It is not file harvesting, file deletion, or extension filtering. Its purpose is to identify unnecessary coupling, recover useful data/behavior/contracts, detach only verified dependency edges, and demonstrate that required semantics survive.

## Independent layers
1. **Data layer** — source records, canonical alphabets, byte fixtures, archives, schemas and provenance.
2. **Behavior layer** — algorithms, executable semantics, protocols, transformations and observable contracts.
3. **Dependency layer** — imports, package dependencies, native linkages, services, permissions, runtime assumptions and network edges.

No layer may be discarded because another layer is obsolete.

## Required stages and artifacts
1. Discovery: source inventory, hashes, manifests, runtime/environment inventory, permission boundaries.
2. Reverse engineering: interface catalog, call/dependency graph, data schemas, protocol/state-machine descriptions, observable behavior fixtures, unknowns register.
3. Classification: canonical, experimental, redundant, obsolete, blocked, sensitive, unknown. Classification requires evidence and confidence; no filename-only destructive decision.
4. Simulation: candidate cut set, incoming/outgoing edges, stranded consumers, replacement requirements, expected capability loss, rollback plan. Dry-run only.
5. Detachment: isolated branch/worktree, reversible edge removal or adapter substitution, no mutation of source archives.
6. Recovery and reconstruction: content-addressed objects, append-only provenance events, preserve every source occurrence even when bytes deduplicate, relationships and canonical authority.
7. Validation: contract tests, differential behavior tests, negative/security tests, independent implementation/interoperability, performance and offline tests.
8. Attachment: authenticated adapter identity, signed approval policy, pinned executable and entry digests, capability grants, lifecycle health, explicit operator activation.

## Decision model
Every component receives status, evidence references, confidence, known consumers, known dependencies, replacement, reversibility, and decision owner. Unknown or partially observed edges block destructive detachment. Candidate score alone cannot authorize removal.

## Seed and wool semantics
A seed is a recovered, versioned data/behavior unit with provenance and contract. Wool is the graph of lineage, semantic relationships, compatibility and dependencies used to knit seeds into a validated package. A byte hash proves byte equality only; it does not prove authorship, canonical status, safety, or semantic equivalence.

## Runtime attachment
Adapters are capability-limited bridges, not generic execution loopholes. Termux adapters run with the Termux app user's permissions. Hash pinning is integrity checking, not identity or approval. Production approval must be cryptographically signed by a separate trust authority. Background operation must expose verified PID identity, readiness, health, stop semantics, log rotation and crash recovery. No automatic boot activation until tested on the target Android device.

## Non-goals and invariants
- No deletion or overwrite of original repositories or canonical archives.
- No unreviewed code execution, privilege escalation, permission bypass, or network activation.
- No inferred canonical status from filename, timestamp, or popularity.
- No silent protocol downgrade or semantic contract change.
- Existing ARTIQ workroom remains optional and preserved.
- Node/Termux compatibility must be tested on the actual aarch64 target.

## Known limitation of v1 implementation
The static graph scanner resolves a subset of literal relative imports and package declarations. It does not yet inspect dynamic loading, native build/link graphs, shell effects, runtime plugin registries, service manifests, Android permissions, or network behavior. Those are explicit next reverse-engineering stages, not silently assumed complete.
