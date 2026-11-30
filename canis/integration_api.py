"""Minimal, fail-closed CANIS integration API (WSGI, standard library only).

This is an API foundation, not a deployed ChatGPT connector. The host must
provide a high-entropy bearer token and a private writable data directory.
Consent records are auditable decisions; they do not themselves enable runtime
capabilities or grant ChatGPT account permissions.
"""
from __future__ import annotations

import hmac
import json
import os
from pathlib import Path
from typing import Callable, Iterable

from canis.consent import ConsentLedgerError, record_event, verify_ledger
from canis.settings import COMPANIONS

MAX_BODY_BYTES = 16 * 1024
ALLOWED_METHODS = {"GET", "POST"}


def _json(status: str, payload: dict) -> tuple[str, list[tuple[str, str]], list[bytes]]:
    raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return status, [("Content-Type", "application/json; charset=utf-8"),
                    ("Content-Length", str(len(raw))), ("Cache-Control", "no-store"),
                    ("X-Content-Type-Options", "nosniff")], [raw]


def _response(start_response: Callable, status: str, payload: dict):
    code, headers, body = _json(status, payload)
    start_response(code, headers)
    return body


def create_app(*, data_dir: str | Path, bearer_token: str | None = None):
    """Create a WSGI app. No default token or permissive development mode exists."""
    token = bearer_token if bearer_token is not None else os.environ.get("CANIS_API_TOKEN")
    root = Path(data_dir)
    ledger = root / "consent.jsonl"

    def app(environ, start_response):
        method = environ.get("REQUEST_METHOD", "GET").upper()
        path = environ.get("PATH_INFO", "/")
        if method == "GET" and path == "/health":
            return _response(start_response, "200 OK", {"service": "canis-integration", "status": "ready"})
        if method not in ALLOWED_METHODS:
            return _response(start_response, "405 Method Not Allowed", {"error": "method_not_allowed"})
        if not isinstance(token, str) or len(token) < 32:
            return _response(start_response, "503 Service Unavailable", {"error": "api_token_not_configured"})
        supplied = environ.get("HTTP_AUTHORIZATION", "")
        expected = "Bearer " + token
        if not hmac.compare_digest(supplied, expected):
            return _response(start_response, "401 Unauthorized", {"error": "unauthorized"})
        if path == "/v1/companions" and method == "GET":
            return _response(start_response, "200 OK", {
                "companions": [{"id": key, "name": value.get("name", key)}
                               for key, value in sorted(COMPANIONS.items())],
                "capabilities_enabled": False,
            })
        if path == "/v1/consent" and method == "GET":
            try:
                records = verify_ledger(ledger)
            except ConsentLedgerError:
                return _response(start_response, "409 Conflict", {"error": "ledger_integrity_failure"})
            return _response(start_response, "200 OK", {"records": records})
        if path == "/v1/consent" and method == "POST":
            try:
                length = int(environ.get("CONTENT_LENGTH") or "0")
                if length < 1 or length > MAX_BODY_BYTES:
                    raise ValueError("invalid_body_length")
                raw = environ["wsgi.input"].read(length)
                if len(raw) != length:
                    raise ValueError("incomplete_body")
                event = json.loads(raw.decode("utf-8"))
                result = record_event(ledger, event)
            except (ValueError, UnicodeDecodeError, json.JSONDecodeError, ConsentLedgerError):
                return _response(start_response, "400 Bad Request", {"error": "invalid_consent_event"})
            return _response(start_response, "201 Created" if result["status"] == "recorded" else "200 OK",
                             {"status": result["status"], "event_hash": result["record"]["event_hash"],
                              "note": "A consent record is not runtime activation."})
        if path.startswith("/v1/actions"):
            return _response(start_response, "403 Forbidden", {"error": "actions_not_implemented"})
        return _response(start_response, "404 Not Found", {"error": "not_found"})

    return app
