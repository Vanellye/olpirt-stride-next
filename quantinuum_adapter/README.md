# ERIA Quantinuum Nexus adapter (guarded scaffold)

This is a server-side integration boundary for the official Quantinuum Nexus Python client, `qnexus`. It deliberately does **not** submit jobs yet.

## Why this boundary

Quantinuum's current platform is Nexus. The retired legacy QAPI endpoints are not used. The adapter imports `qnexus` lazily so local validation and CI work without provider credentials.

## Supported now

- Validate a portable ERIA computational-job manifest.
- Report provider connection state as unconfigured until an operator authenticates in a protected server environment.
- Read account quota metadata when authenticated.
- Fail closed if provider SDK, authentication, or quota information is unavailable.

## Not supported yet

- Creating circuits or InQuanto workflows from ERIA records.
- Submitting compile or execute jobs.
- Selecting or charging a QPU backend.
- Reading or interpreting biological measurements.

A valid manifest is not an approval, a circuit, or a job submission request.

## Setup

Use Python 3.10+ in a private server environment:

```sh
python -m venv .venv
. .venv/bin/activate
pip install -r quantinuum_adapter/requirements.txt
```

Authenticate using the supported `qnexus` login flow in the protected environment (for example, its browser-assisted login). Do not put passwords or tokens in repository files, browser storage, logs, or chat.

Run the local manifest validator:

```sh
PYTHONPATH=. python -m quantinuum_adapter.cli validate path/to/manifest.json
```

Run a read-only account/quota check after authenticating:

```sh
PYTHONPATH=. python -m quantinuum_adapter.cli account-check
```

## Activation gates before any future submission feature

1. Define and review an ERIA-to-circuit/InQuanto compiler with domain-specific tests.
2. Confirm project, backend, and quota using the authenticated account.
3. Add an explicit approval record bound to the exact manifest digest, backend, estimated cost, and expiry.
4. Implement submission only against the current documented `qnexus` API.
5. Add idempotency, audit records, cancellation/status handling, and provider integration tests.
6. Require a separate explicit user approval immediately before any billable QPU execution.

The adapter is computational only. It cannot control biological exposure, DNA modification, or interventions. Computational output is not experimental or biological validation.
