# Genesis 38 — ChatGPT integration readiness

## Target

The implementation target is ChatGPT account settings and supported ChatGPT integrations, not a physical device. This repository cannot write directly into ChatGPT's private Settings UI, toggle account-level Memory, create account permissions, or silently register autonomous agents. The user must control account settings and connection consent inside ChatGPT.

## Current state

All 38 Genesis 38 registry entries have user-authorized human review recorded. That approval is limited to registry inclusion. It is not a runtime activation or ChatGPT integration permission. CANIS Alpha keeps external providers disabled by default and holds conversation context in process memory only.

## ChatGPT product boundaries

- Account Memory is controlled by the user in ChatGPT Settings > Personalization > Memory. A repository integration cannot switch it on, write arbitrary memories into the account, or change the user's Memory summary.
- Data Controls are managed separately in ChatGPT Settings > Data controls. Model-improvement preferences are not a CANIS analytics-consent switch.
- ChatGPT apps/connectors require the user to connect the service and manage its permissions in ChatGPT Settings. The user must approve the connection and any required data sharing.
- Custom GPTs do not use ChatGPT saved Memory, custom instructions, or prior conversations. They therefore cannot be used as the persistent-memory backend for the Genesis pets.
- Current OpenAI help guidance says new GPT creation is unavailable on personal ChatGPT accounts, including Free, Go, Plus, and Pro. Existing GPT editing depends on eligibility and permissions. Do not assume this project can create a new custom GPT on the user's personal account.
- GPT Actions/apps can connect to an external API when the relevant creation and connection features are available. This is an integration surface, not direct access to private ChatGPT settings.

## Implementation sequence

1. Preserve all 38 Genesis identities and existing CANIS companions unchanged.
2. Keep per-pet capability state fail-closed. Registry approval must never imply ChatGPT account Memory, analytics, external app connection, or autonomous action consent.
3. Prepare a ChatGPT-facing integration service/API with explicit scopes, least-privilege endpoints, revocation, audit events, and no secrets in the repository.
4. Prefer a supported ChatGPT app/connector integration where available. The user must initiate connection and approve scopes in ChatGPT. Do not automate or simulate private Settings UI.
5. Map persistent companion memory to an explicit, user-controlled service store with encryption, per-pet isolation, retention, and view/export/delete controls. Do not assume ChatGPT account Memory is a writable application database.
6. Keep analytics off until the user separately opts in to a minimized, aggregated, purpose-limited data pipeline. ChatGPT's Improve the model for everyone setting is separate and must not be treated as analytics consent.
7. Keep autonomous actions disabled by default. For any supported external action, require a narrow allow-list, user confirmation at action time, expiry, idempotency, and a reversible safe state. No feeding, medication, purchases, account/security changes, or physical control.
8. Validate on a test environment, then require separate explicit approval for each integration and each capability before production connection.

## Capability mapping

| Requested capability | ChatGPT-targeted implementation | Default |
|---|---|---|
| Live activation | A user-opened CANIS integration surface, exposed only through a supported ChatGPT app/connector or existing eligible GPT workflow | Off |
| Autonomous actions | Narrow API actions with per-action user confirmation; no unrestricted agent loop | Off |
| Persistent memory | Separate encrypted CANIS data store with consent and user controls; not ChatGPT account Memory | Off |
| Analytics | Separate opt-in, minimized and aggregated telemetry; independent of model-training controls | Off |
| External permissions | User-connected ChatGPT app/connector scopes and API authorization; no private Settings automation | Off |

## Implementation status

- [x] User-authorized registry review recorded for all 38 entries
- [x] Fail-closed per-pet capability policy and tests committed
- [x] Target clarified as ChatGPT Settings/integration, not a physical device
- [x] ChatGPT product boundaries documented
- [ ] Choose supported ChatGPT integration surface available to the account
- [x] Implement initial fail-closed WSGI API foundation and endpoint contract tests (CI verification pending)
- [ ] Add per-user OAuth/scopes and production authentication hardening
- [ ] Encrypted persistent-memory backend and user controls
- [ ] Opt-in privacy-preserving analytics
- [ ] Per-action confirmation and revocation workflow
- [ ] End-to-end tests of ChatGPT connection and data scopes
- [ ] Separate explicit capability approvals

This document describes a staged integration plan. It does not claim ChatGPT settings were changed, an app was connected, a companion was activated, or memory, analytics, autonomous actions, or external permissions were enabled.
