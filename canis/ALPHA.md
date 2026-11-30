# CANIS Alpha — Hybrid Companion Intelligence

CANIS Alpha is a provider-neutral companion runtime. It combines an offline local fallback with an optional external conversational provider adapter.

## Population

The initial registry includes:
- `YARO-0001` — Yaro, the existing cosmic companion from YAROTERRA.
- `CANIS-ORIG-0001` — Moss, an original nature companion.
- `CANIS-ORIG-0002` — Circuit, an original synthetic companion.

These are starter profiles, not a claim that they have been published to ChatGPT settings or any external service. Additional existing pets can be registered through `CompanionRegistry::add` after their owner supplies their profile.

## Hybrid provider contract

Implement `ConversationProvider` for each external AI service. The adapter owns network transport, authentication, rate limits, and provider-specific request formats. Credentials must be supplied through the host application's secure secret store; never commit API keys.

External calls are disabled by default. Set `AlphaConfig::allow_external_provider` only after the user has selected a provider and approved the data sent to it. When disabled or unavailable, Alpha returns a local companion response.

## Memory and privacy

Conversation context is held in process memory for the active session only. Persistent memory is not implemented by this foundation. A future storage adapter must require explicit consent, provide view/export/delete controls, and keep private pet profiles private by default.

## Appearance and presentation

Appearance metadata supports `floating`, `embedded`, and `both` presentation modes. This is platform-neutral profile data; renderers for Android, iOS, web, and desktop must implement their own visual surfaces.

## Build

The Alpha runtime is part of `canis_core`. Build and test using the existing CMake workflow. This is an integration foundation, not a deployed ChatGPT feature or a production-connected AI service.
