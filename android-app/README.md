# Genesis38 Creature Atelier Android mirror

Public web app: https://genesis38-creature-atelier.vercel.app/

The APK bundles the Creature Atelier interface and validated 38-creature registry. Every creature owns a distinct local subagent profile and conversation thread. Local model requests use the native Android bridge. Default endpoint: `http://127.0.0.1:11434/v1/chat/completions`; model: `llama3.2`. A local inference server must still be installed and running on the device; model weights are not bundled. HTTPS is required for LAN endpoints. Local files and threads stay in app WebView storage.

Build: `gradle -p android-app --no-daemon :app:assembleDebug`.

## 0.5.0 — cleaner Android interface and SubAgent ethicus

- Refined responsive layout, spacing, touch targets, focus visibility, and reduced-motion behavior.
- Added an independent **SubAgent ethicus** review panel. It can inspect the latest creature conversation for evidence quality, uncertainty, privacy, consent, safety, reversibility, and required human approval.
- Ethicus runs through the configured local model endpoint. It is advisory only: it does not authorize or execute actions, and it does not claim external verification.
- Preserves all 38 identities, per-creature threads, floating companion tags, care simulation, local document inbox, and device-first inference.

## Independent animated creatures and floating tags

Each identity has a distinct species and emoji identity. Each creature retains its own profile and local conversation thread.

On Android, tap **Float animal tag** from a creature's profile. The first use opens Android's **Display over other apps** permission page; allow it to show the tag above other apps. The tag is draggable. Tapping it opens a compact native chat panel above the current app. The foreground service keeps tags available when the main app is in the background. Remove overlay permission or force-stop the app to end overlay display.

## Creature care and local AI diagnostics

Per-creature affection, fullness, petting, limited treats, meal records, and local care-event history are virtual companion mechanics. Species labels are identity metadata, not real-animal dietary instructions.

The chat view accepts text/Markdown/CSV/JSON/log files and retains the Android document picker. Files are indexed in the selected creature's local knowledge inbox; supported text files are capped at 200 KB each and 50 KB of extracted text per file.

## Local inference connection troubleshooting

The default endpoint is `http://127.0.0.1:11434/v1/chat/completions`. In Android, loopback refers to the phone itself. A connection-refused error means no compatible inference server is listening there. Start a local OpenAI-compatible inference server on the phone, or change the endpoint to a reachable trusted HTTPS endpoint. The native bridge permits HTTP only for loopback and requires HTTPS for non-loopback hosts. The APK does not bundle model weights or launch an inference server.
