# Genesis38 Creature Atelier

Public web app: https://genesis38-creature-atelier.vercel.app/

This is a standalone static app. It does not depend on Floot. The same HTML, CSS, JavaScript and Genesis38 registry are bundled into the Android WebView mirror.

## Creature and agent model
- 38 independently identified creatures, each with its own generated subagent profile and private local conversation thread.
- Each creature has a dedicated role prompt derived from its identity and specialty.
- 24 specialist profiles cover architecture, Android, C++/NDK, web, AI systems, local inference, backend, security, QA, DevOps, data, research, mathematics, UX, product design, creative direction, 3D geometry, music, knowledge, governance, performance, documentation, accessibility and integration.
- Floating agent cards are individually draggable. Unified mode asks the selected creature and up to four selected specialists in parallel and combines their responses.

## Local model
Default endpoint: `http://127.0.0.1:11434/v1/chat/completions`
Default model label: `llama3.2`

A compatible inference server must be installed and running on the same device. This repository does not bundle model weights or a provider API key. On Android the native Java bridge makes local HTTP requests without browser CORS; on a normal browser the server must allow the page's origin. For a LAN model host, use HTTPS. A connection test in the UI reports endpoint failures rather than silently switching to cloud.

## Local files and privacy
Supported text files are indexed locally in browser/app storage. Conversations and file excerpts remain local and are not sent to a cloud service by this app. Unified agent calls are multiple requests to the same configured local model.

## Android build
`gradle -p android-app --no-daemon :app:assembleDebug`

The debug APK CI workflow validates JavaScript and the 38 unique registry IDs/seeds before assembling the APK.


## Fast agent orchestration (1.5.3)

Each creature receives its own fast first response. When unified collaboration is enabled, up to three selected specialist agents run in parallel; the selected specialists rotate between turns so the full roster gets a turn over time. The classical quantum-inspired orchestrator compares candidate outputs by relevance and evidence cues. It does not perform quantum computation or claim quantum speedup. Model response speed depends on the device, model, context length, and available memory.
