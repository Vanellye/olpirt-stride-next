# Genesis38 Quantinuum Nexus bridge

## Integration boundary

The app includes a Quantum Lab client. It does **not** call Quantinuum's retired QAPI endpoints and does not embed or persist Quantinuum credentials. It talks to a private broker owned and operated by the user. The broker must use Quantinuum Nexus and the supported `qnexus` client for authentication, compilation, emulator execution, hardware submission, job status and result retrieval.

Official entry points:
- Nexus Console: https://docs.quantinuum.com/nexus/
- qnexus authentication: https://docs.quantinuum.com/nexus/nexus_api/auth.html
- Nexus jobs API: https://docs.quantinuum.com/nexus/nexus_api/jobs.html
- Nexus getting started: https://docs.quantinuum.com/nexus/trainings/getting_started.html

Nexus login is performed by the broker using the supported browser authentication flow. Do not put a Nexus username/password, API token, or private credential in the APK, JavaScript, Git repository, or chat. The broker should keep auth material in its protected local user environment and expose only an authenticated loopback or HTTPS endpoint.

## App-side broker contract

The Genesis38 client sends these requests to the configured broker URL:

- `GET /health` → JSON with `provider: "quantinuum-nexus"`, `authenticated: boolean`, and optional `targets: string[]`.
- `POST /v1/quantum/jobs` → `{target, language, program, shots, client, hardware_approved}`; returns `{job_id, status, target}`.
- `GET /v1/quantum/jobs/{job_id}` → status and, when completed, result metadata/data.

Supported app target labels are `helios-emulator`, `h2-emulator`, `helios`, and `h2`. Supported language labels are `guppy` and `pytket`. These are **Genesis38's broker contract**, not Quantinuum REST API paths or a claim that the app knows the internal Nexus submission schema. The broker must map them to the currently supported qnexus APIs and check the user's Nexus project, permissions and quotas before compiling or submitting.

## Safety and execution policy

1. Start with a syntax/compile check and emulator run. The app defaults to emulator targets.
2. Hardware targets require an explicit in-app approval flag. The broker must independently re-check permissions, quota, cost and a fresh approval policy; never trust the client flag alone.
3. Use bounded shots, job timeouts, rate limits, idempotency, structured audit records and cancellation where supported.
4. Keep program and result data scoped to the user's Nexus project. Avoid logging secrets or sensitive payloads.
5. Accept only HTTPS for remote brokers. HTTP is allowed only on loopback for local development.
6. A reachable broker is not proof of a connected Quantinuum account; the health response must distinguish connectivity from authentication.

## Current implementation status

- App UI and broker client are present in the Android asset bundle and standalone web atelier.
- Android uses a native HTTP bridge so local loopback brokers do not depend on WebView CORS.
- Emulator-first target selection and a hardware confirmation gate are present.
- CI fixtures test URL policy, health routing, emulator submission and the hardware approval gate.
- A working Nexus account, authenticated broker process and actual Quantinuum job run are still required for live provider verification. No live quantum hardware result is claimed by the app-side integration alone.
