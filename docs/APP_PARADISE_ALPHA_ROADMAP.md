# App Paradise — CANIS Alpha Ecosystem Roadmap

## Product direction
App Paradise is the CANIS companion ecosystem: one provider-neutral companion identity and conversation core surfaced through web, Android, and iOS applications. It is an ecosystem, not a marketplace. Users can create original AI companions and register existing pets they own.

## Alpha baseline
The current feature branch contains:
- A companion registry seeded with Yaro (existing cosmic companion), Moss (original nature companion), and Circuit (original synthetic companion).
- Shared personality and appearance metadata, including floating, embedded, and both presentation modes.
- A local conversational fallback and provider-neutral `ConversationProvider` contract.
- External provider calls disabled by default, with an explicit runtime consent gate.
- A host-provided `ConversationMemory` interface; writes are disabled until explicit memory consent is enabled.
- Unit tests for population, local fallback, provider gating, and memory consent/delete hooks.

## Product architecture
1. **CANIS Core** — platform-neutral registry, profile validation, conversation contracts.
2. **Alpha Orchestrator** — provider selection, local fallback, policy checks, request minimization.
3. **Companion Data** — versioned profile interchange, ownership/provenance, privacy scope.
4. **Memory Adapter** — host-managed encrypted storage, consent, read/export/delete, retention.
5. **Presentation SDK** — floating overlay and embedded view contracts, accessibility, animation state.
6. **Host Applications** — web, Android, iOS; host app owns secrets, permissions, lifecycle, and platform UI.
7. **Operations** — CI matrix, release signing, versioned catalog, crash/privacy telemetry with opt-out.

## Milestones
### A1 — Core contracts (in progress)
- [x] Companion registry and starter population
- [x] Local conversational fallback
- [x] Provider abstraction and default-off external call gate
- [x] Memory adapter interface and consent-gated writes
- [x] Host tests for provider and memory gates
- [ ] Build and test the latest commit in CI

### A2 — Provider adapters
- Implement one explicitly selected provider adapter.
- Keep credentials in host secure storage; never place keys in source, issue descriptions, or client bundles.
- Add timeouts, cancellation, retry limits, rate limits, and provider failure fallback.
- Minimize outbound context; disclose provider and data categories before first use.

### A3 — Memory and profile interchange
- Define a versioned JSON profile schema and migration policy.
- Implement host-side encrypted storage, read, export, delete, and retention controls.
- Keep user-owned pet records separate from original AI companion profiles.
- Support import/export with schema validation and duplicate-ID rejection.

### A4 — Cross-platform presentation
- Web first as reference renderer, then Android and iOS host adapters.
- Floating mode must be user-toggleable and respect OS overlay restrictions.
- Embedded mode must work inside app screens and accessible layouts.
- Add reduced-motion, text alternatives, pause/hide controls, and lifecycle-safe rendering.

### A5 — Ecosystem release
- Publish a versioned companion catalog only with explicit owner/publication permission.
- Provide privacy labels, compatibility matrix, changelog, signed artifacts, and rollback.
- Verify web, Android ABI, iOS simulator/device, offline fallback, and accessibility.
- ChatGPT-native settings modification is out of scope; integrations use supported host APIs and user-approved connectors.

## Security and product guardrails
- No external provider call unless the user has approved the provider and sharing for that session.
- No persistent memory writes unless the user has enabled memory consent.
- Memory view/export/delete must be available before persistent storage is called production-ready.
- API keys and signing credentials stay outside the repository.
- Pet registration requires user ownership/authority; private profiles remain private by default.
- Companions are AI software, not living animals or substitutes for professional care.
- No autonomous feeding, medication, gates, vehicles, shock, or aversive control.
- Keep work on `feature/cmake-canis-foundation`; do not rewrite or merge `main` without explicit approval.

## Acceptance gates
A release candidate requires passing host tests, Android and iOS build jobs, provider adapter mock tests, memory privacy tests, schema compatibility tests, and a documented human review of publication permissions.
