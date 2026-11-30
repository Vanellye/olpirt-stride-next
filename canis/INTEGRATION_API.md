# CANIS integration API foundation

## Scope

This is a framework-neutral WSGI API foundation for a future user-connected ChatGPT app/connector or other supported client. It does not modify ChatGPT Settings, connect an app, or grant account-level permissions.

## Runtime contract

Create the WSGI application with `canis.integration_api.create_app(data_dir=...)`. Configure `CANIS_API_TOKEN` in the host secret manager, or inject a token of at least 32 characters at application construction. Never commit the token. The host must terminate TLS, restrict network ingress, protect the data directory, and provide backups/retention policy.

The implementation uses only the Python standard library plus existing CANIS consent-ledger modules. It is not a production deployment or a complete authentication system: bearer-token rotation, per-user identities, rate limiting, request tracing, and managed key rotation remain host/integration work.

## Endpoints

| Method | Path | Behavior |
|---|---|---|
| GET | `/health` | Public liveness response; no private data |
| GET | `/v1/companions` | Authenticated companion identity list |
| GET | `/v1/consent` | Authenticated, integrity-verified consent ledger |
| POST | `/v1/consent` | Authenticated append of a schema-validated, idempotent consent event |
| POST | `/v1/actions` | Explicitly denied; no action API is exposed |

Consent event schema and supported companion IDs are inherited from `canis.consent`. A ledger entry records a decision; it is not an authorization grant and never flips a capability gate.

## Security behavior

- All authenticated routes require a configured bearer token; no development bypass or default token exists.
- Token comparison uses constant-time comparison.
- Request bodies are capped at 16 KiB.
- Responses are JSON, `Cache-Control: no-store`, and `X-Content-Type-Options: nosniff`.
- Consent writes use the existing hash-chained ledger and duplicate event IDs are idempotent.
- Ledger verification failures return conflict; unknown routes are not exposed.
- No endpoint enables memory, analytics, autonomous actions, external devices, provider calls, or ChatGPT settings.

## Not yet implemented

- User/account identity and scoped OAuth authorization suitable for a published ChatGPT app.
- Encrypted persistent memory, including per-pet isolation and view/export/delete endpoints.
- Opt-in analytics pipeline and aggregation controls.
- Action execution, confirmation UX, revocation of external OAuth grants, and idempotent action receipts.
- Production deployment, TLS/ingress configuration, operational monitoring, and end-to-end ChatGPT connection tests.

These are explicit release gates. Do not represent this foundation as a live ChatGPT integration.
