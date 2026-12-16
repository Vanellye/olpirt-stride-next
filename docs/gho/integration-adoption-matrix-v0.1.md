# Ɣơ Integration Adoption Matrix — 0.1

**Status:** Initial repository search and contract staging; not a claim of universal deployment.

| Surface | Evidence found | Current status | Required next step |
|---|---|---|---|
| CodEXgen shared codec workbench | JavaScript, Python, Kotlin adapter descriptions; OG/0 and Ɣơ/2 fixtures; prior local conformance report | Cross-runtime codecs documented. New shared contract and Termux verifier are staged in draft PR [#139](https://github.com/Vanellye/CodEXgen/pull/139), not merged. | Merge after review; run the Termux verifier on the owner's actual device; add ethical-gate tests and per-adapter manifests. |
| Android / Kotlin Pantheon runtime gate | `PantheonRuntimeGate.kt` validates envelopes and prepares a review record; it has no executor and reports `actionTaken=false`. | Review boundary exists. Caller-supplied authorization and review fields are not cryptographic identity or consent proof. | Implement verified identity, consent evidence, exact-scope authorization, expiry/replay protection and tests before any side-effecting integration. |
| C99 Pantheon DO gate | `pantheon/DO.c` performs explicit presence and exact-scope checks; execution remains separate. | Narrow approval helper exists; not a complete Ethical Interlock implementation. | Bind verified approval and notice/consent records; preserve no-execution boundary; test lifecycle. |
| JavaScript / Python / Kotlin codec adapters | Existing profile adapters and shared vector references in CodEXgen. | Historical local validation report exists; current branch tests have not been rerun in this migration. | Run all suites from the same revision and record results in the manifest. |
| Termux host | A read-only verifier is staged in CodEXgen PR #139. | Not installed or run on the user's phone by this chat. | Run it from the CodEXgen root on Termux and return the complete output for review. |
| OLPIRT / CHANGELINK / PONS / VOID SHIELD | Architecture and ethical interlock documents staged in this repository's publication branch. | Documentation only; no live gateways or network adapters connected. | Add explicit adapters one at a time with owner enrollment, read-only telemetry, independent tests and rollback. |
| Other repositories on both GitHub accounts | Initial search found no additional Ɣơ codec references beyond CodEXgen and a project-level OLPIRT mention. | Not fully inventoried; no assumption of adoption or non-use. | Complete paginated repository and branch review; inspect source trees for imports, profile strings, fixture copies, generated artifacts and Termux scripts. |

## Adoption rules

- A repository is not considered migrated merely because it links to this specification.
- Each actual consumer must carry a versioned manifest and pass the shared fixtures.
- Every plugin, gateway, service, shell script, Android app, and native bridge must disclose capabilities and pass the Ethical Interlock before side effects.
- A local Termux verifier result applies only to that tested checkout and device environment.
- Keep SQEIB and all original canonical byte fixtures unchanged.
- No global rollout, network-wide coverage, or live deployment is claimed until separately verified.
