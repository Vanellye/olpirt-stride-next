# Genesis38 Creature Atelier Android mirror

Public web app: https://genesis38-creature-atelier.vercel.app/\n\nThe APK bundles the same Creature Atelier interface and validated 38-creature registry as the public web page. Every creature owns a distinct local subagent profile and conversation thread. Local model requests use the native Android bridge. Default endpoint: `http://127.0.0.1:11434/v1/chat/completions`; model: `llama3.2`. A local inference server must still be installed and running on the device; model weights are not bundled. HTTPS is required for LAN endpoints. Local files and threads stay in app WebView storage.

Build: `gradle -p android-app --no-daemon :app:assembleDebug`.
