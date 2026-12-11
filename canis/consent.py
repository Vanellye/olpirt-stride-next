"""Append-only, hash-chained CANIS consent ledger.

The ledger records consent decisions; it does not grant consent by itself.
Callers must supply an explicit, validated event from the consent owner.
"""
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
from typing import Any

from canis.settings import COMPANIONS

FIELDS = {"event_id", "companion_id", "category", "decision", "policy_version", "recorded_at"}
CATEGORIES = {"memory", "external_provider", "analytics", "voice", "device_control"}
GENESIS = "0" * 64


class ConsentLedgerError(ValueError):
    """Invalid consent event or ledger integrity failure."""


def _canonical(value: dict[str, Any]) -> bytes:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def validate_event(event: dict[str, Any]) -> dict[str, Any]:
    if not isinstance(event, dict) or set(event) != FIELDS:
        raise ConsentLedgerError("Consent event has missing or unknown fields")
    if not isinstance(event["event_id"], str) or not event["event_id"].strip():
        raise ConsentLedgerError("event_id is required")
    if event["companion_id"] not in COMPANIONS:
        raise ConsentLedgerError("Unknown companion identity")
    if event["category"] not in CATEGORIES:
        raise ConsentLedgerError("Unsupported consent category")
    if event["decision"] not in {"granted", "revoked"}:
        raise ConsentLedgerError("Decision must be granted or revoked")
    if type(event["policy_version"]) is not int or event["policy_version"] < 1:
        raise ConsentLedgerError("policy_version must be a positive integer")
    stamp = event["recorded_at"]
    if not isinstance(stamp, str) or not stamp.endswith("Z"):
        raise ConsentLedgerError("recorded_at must be UTC ISO-8601 ending in Z")
    return dict(event)


def _seal(event: dict[str, Any], previous_hash: str) -> dict[str, Any]:
    body = {"event": event, "previous_hash": previous_hash}
    return {**body, "event_hash": hashlib.sha256(_canonical(body)).hexdigest()}


def verify_ledger(path: str | Path) -> list[dict[str, Any]]:
    path = Path(path)
    if not path.exists():
        return []
    records = []
    previous = GENESIS
    seen = set()
    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        try:
            record = json.loads(line)
            if set(record) != {"event", "previous_hash", "event_hash"}:
                raise ValueError("invalid record fields")
            event = validate_event(record["event"])
            if event["event_id"] in seen:
                raise ValueError("duplicate event_id")
            expected = _seal(event, previous)
            if record != expected:
                raise ValueError("hash chain mismatch")
        except Exception as exc:
            raise ConsentLedgerError(f"Ledger verification failed at line {number}: {exc}") from exc
        records.append(record)
        seen.add(event["event_id"])
        previous = record["event_hash"]
    return records


def has_active_grant(
    path: str | Path, companion_id: str, category: str
) -> bool:
    """Resolve the latest verified decision for one companion and purpose.

    A missing ledger or missing matching event denies access. Any malformed
    record or broken hash chain raises ConsentLedgerError; callers must fail
    closed rather than treating verification errors as consent.
    """
    if companion_id not in COMPANIONS:
        raise ConsentLedgerError("Unknown companion identity")
    if category not in CATEGORIES:
        raise ConsentLedgerError("Unsupported consent category")
    records = verify_ledger(path)
    latest = None
    for record in records:
        event = record["event"]
        if event["companion_id"] == companion_id and event["category"] == category:
            latest = event
    return latest is not None and latest["decision"] == "granted"


def record_event(path: str | Path, event: dict[str, Any]) -> dict[str, Any]:
    """Append an explicit event. Identical retries are idempotent."""
    event = validate_event(event)
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    records = verify_ledger(path)
    for record in records:
        if record["event"]["event_id"] == event["event_id"]:
            if record["event"] == event:
                return {"status": "duplicate", "record": record}
            raise ConsentLedgerError("event_id already exists with different content")
    previous = records[-1]["event_hash"] if records else GENESIS
    record = _seal(event, previous)
    descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o600)
    try:
        os.write(descriptor, _canonical(record) + b"\n")
        os.fsync(descriptor)
    finally:
        os.close(descriptor)
    return {"status": "recorded", "record": record}
