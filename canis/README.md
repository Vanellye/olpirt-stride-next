# CANIS

CANIS is a cross-platform, non-diagnostic companion foundation with a native core, platform bridges, and a provider-neutral conversational layer.

## Alpha companion runtime
See [ALPHA.md](ALPHA.md) for hybrid Alpha architecture, starter population, provider contract, privacy boundaries, and appearance model.

The starter population includes Yaro (existing profile), Moss, and Circuit (original companion profiles). External AI providers are opt-in and disabled by default. Persistent conversation memory and ChatGPT-native settings integration are not implemented by this core.

## Build
Use the repository root CMake configuration. Host validation builds the CANIS library, CLI self-check, and CTest suite. Android and iOS bridges expose native integration points; host applications remain responsible for permissions, provider secrets, consent, and visual rendering.
