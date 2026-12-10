# UCDS-001 — Universal Core Development Standard

**Version:** 1.0.0 | **Status:** Foundational specification / inventory in progress  
**System:** ERIA Unified Development Matrix | **Domains:** EXISTING / MYTHICAL / EXPERIMENTAL  
**Base:** feature/cmake-canis-foundation | **Protected:** main remains untouched

## 1. Purpose
UCDS establishes common engineering, data, security, verification, integration and release requirements across divisions without forcing a single language or runtime. Each division remains independently buildable.

EXISTING means repository/runtime artifacts have been located; presence is not proof of readiness. MYTHICAL means conceptual, symbolic or theoretical architecture; formalization does not prove a metaphysical interpretation. EXPERIMENTAL means prototype, simulation or research; results must state environment, uncertainty and evidence class.

## 2. Governing principles
1. Preserve working systems and repository history.
2. Never write directly to protected main for this initiative.
3. Use isolated feature branches and reviewable commits.
4. Inspect before modifying; record repository, branch and commit.
5. Keep divisions independently buildable and testable.
6. Use versioned contracts and explicit dependencies.
7. Distinguish PROPOSED, DESIGNED, PROTOTYPED, TESTED, VERIFIED and RELEASED.
8. Make uncertainty, limitations and provenance visible.
9. Fail closed for authorization, external actions and unavailable dependencies.
10. Verify backups and restore procedures before release.

## 3. Three-domain matrices

### EXISTING
- **ERIA Core:** shared runtime and platform integration; authoritative module inventory required.
- **PANTHEON:** C/C++ runtime modules, provider abstractions, Kotlin runtime gate and tests are present on inspected CodEXgen branches; build and integration validation remain required.
- **OLPIRT / STRIDE:** platform coordination, orchestration, governance and native integration artifacts.
- **CANIS:** native C/C++ scaffold, Go gateway, Python consent/API modules, capability gates and tests. Partial implementation, not production-certified.
- **DIG.tool:** Go/CANIS verification shell workflow and transient dry-run MCP gateway. Staging is not execution.
- **Genesis38 / Creative:** Creature Atelier, local gateway, companion app and media/quantum-lab files; runtime tests required.
- **Quantum Lab:** browser-local 1–8 qubit statevector simulator and optional Quantinuum Nexus bridge; simulation and provider results are distinct.
- **Hardware / ARTIQ:** read-only discovery probes and profiles; no hardware readiness assumed.
- **ASH:** financial provider schema, simulator adapter, provider registry and financial-tunnel artifacts are present; no live transaction readiness is claimed.
- **Scientific Research:** Elixir FASTQ, instrument, SAM and VCF adapters plus tests are present; dataset provenance and reproducibility review remain required.

### MYTHICAL
OLPIRT, Seven Seeds, Seed Pit, Returning Coil, Skern, Lux, Aether, Velum, Pons, Libertas, Dependentia, Faculty Engine, Dimensional Ink, Infinite Atelier and four-dimensional knowledge topology are conceptual until mapped to concrete implementations and evidence. Each concept needs a stable ID, definition, purpose, implementation hypothesis, dependencies, representation and validation plan. Metaphor is not physical evidence.

### EXPERIMENTAL
Quantum-inspired algorithms; spatial graphs and multidimensional topology; signal processing and electromagnetic measurement; ARTIQ/device research; bioinformatics and multi-omics; longevity literature analysis; creative generation and media rendering; agent-assisted development. Each experiment declares question, hypothesis, inputs, method, environment, safety boundaries, outputs, uncertainty and reproducibility steps. Simulated output is never labeled as physical measurement or hardware execution.

## 4. Division specifications
Machine-readable division manifests in `governance/DIVISION_MANIFESTS.json` define scope, domain, repository anchors, interfaces, dependencies, safety boundaries, tests and activation gates. The consolidated three-domain inventory is `governance/MATRIX_INVENTORY.json` and is checked by DIG against the three source matrices.

- **ERIA Core:** runtime conventions, platform integration, shared data contracts and module registry.
- **PANTHEON:** composition, dependency injection, provider registration and native interoperability; explicit graph and lifecycle rules.
- **OLPIRT / STRIDE:** orchestration, evolution records and governance; auditable state changes and rollback.
- **CANIS:** companion registry, native adapters, consent ledger, capability gates and Sett Gateway. Consent records do not independently grant runtime permission.
- **DIG.tool:** repository inspection, deterministic validation, build/test orchestration and evidence collection. MCP staging remains transient and dry-run-only.
- **Quantum Lab:** mathematical models, classical simulation, circuit interchange and optional provider bridges. Hardware disabled by default; per-job approval required.
- **Hardware:** device discovery, capability declarations, native interfaces and bench verification. Read-only by default.
- **Creative:** Atelier, Dimensional Ink, music/media engines and rendering; format, persistence and export tests required.
- **ASH Financial:** read-only adapters, normalization and simulation; no automatic live transaction execution.
- **Research:** scientific ingestion, provenance and reproducible analysis; uncertainty and consent boundaries required.

## 5. Shared contracts
`governance/contracts.schema.json` contains eight JSON Schema Draft 2020-12 definitions:
DataEnvelope (transport/source/destination/payload/provenance); KnowledgeNode (typed knowledge/artifact); Relationship (directed edge and bounded confidence); ProvenanceRecord (origin/transformation lineage); EvidenceRecord (method/outcome/limitations/digest); GovernanceDecision (scoped decision/expiry/audit); SpatialCoordinate (coordinate system/dimensions/units); SimulationState (model/parameters/environment/uncertainty).

Producers include schema_version. Consumers reject unsupported major versions and unknown security-sensitive fields.

## 6. Technical prerequisites

### Source control
Inspect branch ancestry and working state before edits. Protect main; use feature branches and PR review. Record commit SHA, changed paths and test evidence. No force-push or branch rewrite without explicit authorization. Never commit secrets.

### Runtime/build
Declare language, runtime/compiler, OS, CPU architecture, SDK/NDK, native dependencies, build commands and minimum supported versions. Lock dependencies where supported.

### API/data
Use OpenAPI 3.1 where applicable; define request/response/error schemas, authentication/authorization, timeouts, bounded payloads, rate limits and idempotency for writes. Document migrations, retention, backup and restore.

### Security/privacy
Least privilege, fail-closed defaults, protected secret storage, TLS in production, input validation, safe errors, audit logs and explicit consent. Identity, consent, authorization and capability are separate.

### Android/hardware
Declare min/target/compile SDK and ABI; verify Gradle, NDK, native libraries, signing and real target devices. Read-only discovery precedes write/actuation. Physical actions require narrow per-action authorization.

### Operations
Structured logs, correlation IDs, health checks, measured performance baselines, backup integrity, restore tests and explicit local/cloud fallback contracts. Cloud fallback must not silently overwrite authoritative local data.

## 7. Verification
Statuses: PROPOSED (idea); DESIGNED (specification); PROTOTYPED (isolated implementation); TESTED (named tests executed); VERIFIED (required tests passed with linked evidence); RELEASED (authorized deployment); DEPRECATED (retired).

Repository presence is not proof of build success. Compilation is not proof of security, compatibility or production readiness.

DIG structural verification: run `bash tools/ucds/dig.sh`. It runs Go tests and validates matrices, manifests, registry and schemas; it is read-only.

AVS evidence verification: `go run . verify-ledger -ledger ../../governance/evidence/ledger.jsonl`. Missing/empty ledger is NO_EVIDENCE_RECORDS, not a passing audit. Hash integrity is not truth; reviewers assess method, source and limitations.

## 8. Cross-matrix integration
EXISTING provides implementation anchors; MYTHICAL provides formalizable concepts; EXPERIMENTAL provides controlled research. Conditional promotion:
MYTHICAL → SPECIFICATION → EXPERIMENTAL → VALIDATION → EXISTING.
Every integration records provider, consumer, contract version, data classification, authorization, failure behavior and rollback. No automatic promotion.

## 9. Activation gates
- **G0 Discovery:** repositories, branches, files, dependencies and baseline recorded.
- **G1 Specification:** scope, contracts, threat model, compatibility and acceptance criteria approved.
- **G2 Prototype:** isolated implementation builds and is inspectable.
- **G3 Verification:** required unit, integration, contract, security, compatibility and recovery tests pass.
- **G4 Integration:** interfaces and end-to-end behavior verified.
- **G5 Release authorization:** explicit approval, backup, artifact integrity, signing and rollback confirmed.
- **G6 Evolution:** monitoring, maintenance, debt tracking and reassessment established.

No gate passes by assertion; each links evidence and exceptions.

## 10. Change management
Changes require proposal, affected-division list, compatibility/security analysis, migration plan, tests and approval. Breaking changes increment major version; compatible additions increment minor; clarifications increment patch.

## 11. Initial acceptance
All matrices parse; all division IDs are unique; registry references resolve; eight schemas parse; DIG tests and structural validation pass; AVS refuses to treat missing evidence as verified; branch/commit are recorded; main remains unchanged.

## 12. Governing declaration
Preserve what exists. Formalize what is conceptual. Experiment with what is unknown. Verify what is built. Integrate only through explicit contracts and authorization.

PRESERVE HUMAN PURPOSE.  
TEST CLAIMS AGAINST EVIDENCE.  
MAKE UNCERTAINTY VISIBLE.  
KEEP AUTOMATED ACTIONS ACCOUNTABLE.
