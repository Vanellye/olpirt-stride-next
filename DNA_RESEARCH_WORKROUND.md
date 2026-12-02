# ERIA DNA Research — Floot-independent work-round

## Purpose
A GitHub-native, portable research workspace that replaces Floot as the source of truth for the ERIA DNA research workflow. The repository owns source, schemas, validation, CI and release artifacts. GitHub Pages can host the static research console after Pages is enabled for this repository.

## Operating model
- **Source of truth:** Git branches, commits, JSON schemas, signed/reviewed pull requests and release tags.
- **User interface:** static HTML/CSS/TypeScript-free JavaScript console in `research-console/`; no vendor-specific runtime.
- **Data:** local-first browser storage; explicit JSON/CSV import/export. No sample data is silently uploaded.
- **Validation:** GitHub Actions checks JSON syntax, schema shape and static asset references on pull requests.
- **Evidence:** every record carries provenance, method, units, timestamp, uncertainty and review status.
- **Quantum research:** provider-neutral job manifests. Simulator/demo outputs are marked simulated; Quantinuum Nexus/InQuanto adapter is a future server-side integration, never a fake endpoint.
- **Governance:** read-only biological measurement records. No DNA editing, biological exposure, stimulation, or intervention controls.

## Work-round tracks
1. **R1 — Portable console:** open `research-console/index.html` locally or publish it with GitHub Pages.
2. **R2 — Molecular evidence registry:** sequence metadata, assay records, spectroscopy observations and provenance.
3. **R3 — Quantum job desk:** create and export provider-neutral molecular calculation manifests; emulator-only until an authorized Nexus connection exists.
4. **R4 — AVS review:** evidence grading, control checks, uncertainty and independent reviewer sign-off.
5. **R5 — CI and release:** GitHub Actions validation, pull-request review, tagged releases and downloadable artifacts.

## Research interpretation guardrails
- DNA vibrational modes reported in spectroscopy literature are generally in GHz–THz / far-infrared regimes depending on the mode and hydration state. A simple 11.11 Hz arithmetic ladder is not evidence of a DNA resonance.
- A computational prediction is not an experimental observation.
- A spectroscopy peak is not proof of biological function or a causal interface.
- Keep negative results, calibration records, control conditions and uncertainty with every observation.

## Quick start
Open `research-console/index.html` in a modern browser. Add records locally, then export a JSON backup. No Floot account or runtime is required.

## Hosting
Enable GitHub Pages for the repository with source set to GitHub Actions. The included workflow deploys the static console on pushes to this feature branch only after the branch is merged or the workflow trigger is adjusted by the repository owner. Until Pages is enabled and a deployment succeeds, use the local console.

## Security
Do not put API keys, Nexus tokens, private sample identifiers, protected health information or credentials in the repository. Any future Quantinuum adapter must run server-side, use an approved secret store, require explicit job approval and log provider job IDs and costs.
