# Genesis38 Creature Atelier Android mirror

Public web app: https://genesis38-creature-atelier.vercel.app/\n\nThe APK bundles the same Creature Atelier interface and validated 38-creature registry as the public web page. Every creature owns a distinct local subagent profile and conversation thread. Local model requests use the native Android bridge. Default endpoint: `http://127.0.0.1:11434/v1/chat/completions`; model: `llama3.2`. A local inference server must still be installed and running on the device; model weights are not bundled. HTTPS is required for LAN endpoints. Local files and threads stay in app WebView storage.

Build: `gradle -p android-app --no-daemon :app:assembleDebug`.

## Independent animated creatures and system-wide tags (0.4.0)

Each of the 38 identities now has a distinct animal species and emoji identity, animated in the shared web and Android interface. Each creature retains its own profile and local conversation thread.

On Android, tap **Float animal tag** from a creature's profile. The first use opens Android's **Display over other apps** permission page; allow it to show the tag above other apps. The tag is draggable. Tapping it opens a compact native chat panel above the current app, so you can message that creature without switching apps. The panel uses the creature's own system prompt and separately persisted local conversation history. The foreground service keeps tags available when the main app is in the background. Remove the app's overlay permission or force-stop the app to end overlay display.

The native callback router now keeps a separate promise callback per request so concurrent specialist replies do not overwrite one another. Unified requests still use the configured local inference endpoint; a compatible local server and model must be running on the device. No model weights or hosted API key are bundled.


Build version: 0.4.1 — includes independent floating local-chat panels.

## Creature care and local AI diagnostics

The 0.4.4 care update adds per-creature affection, fullness, petting, limited treats, meal records, and a local care-event history. These are virtual companion mechanics. Species labels are identity metadata, not real-animal dietary instructions.

The chat view accepts dropped text/Markdown/CSV/JSON/log files in browsers and retains the Android document picker for APK users. Files are indexed in the selected creature's local knowledge inbox; supported text files are capped at 200 KB each and 50 KB of extracted text per file.

### Local inference connection troubleshooting

The default endpoint is `http://127.0.0.1:11434/v1/chat/completions`. In Android, loopback refers to the phone itself. A connection-refused error means no compatible inference server is listening there. Start a local OpenAI-compatible inference server on the phone, or change the endpoint to a reachable trusted HTTPS endpoint. The native bridge permits HTTP only for loopback and requires HTTPS for non-loopback hosts. The APK does not bundle model weights or launch an inference server.
