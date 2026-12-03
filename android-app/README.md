# Genesis38 Companion for Android

Native Android WebView shell with a bundled, validated 38-pet registry, draggable companion marker, local text-file inbox, local retrieval, and an asynchronous native HTTP bridge to an OpenAI-compatible on-device model.

## Build

```bash
gradle :app:assembleDebug
```

APK: `app/build/outputs/apk/debug/app-debug.apk`

## Local model

Default endpoint: `http://127.0.0.1:11434/v1/chat/completions`  
Default model: `llama3.2`

Run a local inference server on the Android device and expose an OpenAI-compatible chat-completions route. Plain HTTP is deliberately restricted to localhost; use HTTPS for a LAN endpoint. The native bridge performs network calls off the UI thread and does not send local conversations to hosted services.

## Hosted Atelier

After publishing the hosted Atelier, enter its HTTPS URL in the companion app and choose **Open hosted Atelier**. Sign in there; hosted AI tools remain behind the Workplay consent gate. The app does not store a provider API key.

## Privacy and limits

- Imported text files are limited to 200 KB each and kept in app WebView local storage.
- Supported inbox types: TXT, MD, CSV, JSON, LOG and text MIME types.
- Matched excerpts are sent only to the configured local model from this native screen.
- Cloud conversation is performed only after opening the hosted Atelier and accepting its separate consent gate.
- Companion personas are software agents; no sentience or autonomous external action is implied.
