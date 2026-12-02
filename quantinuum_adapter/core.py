"""Fail-closed manifest validation and read-only Nexus account checks.

No job submission functions are exposed in this scaffold.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any

REQUIRED_FLAGS = {
    "biologicalExposure": False,
    "dnaModification": False,
    "interventionControl": False,
}


class AdapterError(RuntimeError):
    """Raised when a manifest or provider precondition is not satisfied."""


def load_manifest(path: str | Path) -> dict[str, Any]:
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise AdapterError(f"Cannot read valid JSON manifest: {exc}") from exc
    validate_manifest(data)
    return data


def validate_manifest(data: dict[str, Any]) -> str:
    if not isinstance(data, dict):
        raise AdapterError("Manifest must be a JSON object")
    if data.get("provider") != "unconfigured":
        raise AdapterError("Manifest provider must remain unconfigured until reviewed")
    if data.get("execution") != "not_submitted":
        raise AdapterError("Only non-submitted manifests are accepted")
    if data.get("evidenceClass") != "computational_request_only":
        raise AdapterError("Manifest must be classified as computational_request_only")
    flags = data.get("safety")
    if not isinstance(flags, dict) or any(flags.get(k) is not v for k, v in REQUIRED_FLAGS.items()):
        raise AdapterError("Safety flags must explicitly disable biological actions")
    if not data.get("createdAt"):
        raise AdapterError("Manifest requires createdAt provenance")
    canonical = json.dumps(data, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def nexus_account_check() -> dict[str, Any]:
    """Read account/quota metadata only; never submit, compile, or execute work."""
    try:
        import qnexus as qnx  # type: ignore[import-not-found]
    except ImportError as exc:
        raise AdapterError("qnexus is not installed; install the adapter requirements") from exc

    try:
        quotas = qnx.quotas.get_all()
    except Exception as exc:  # provider SDK exceptions vary by release
        raise AdapterError(
            "Nexus account is not authenticated or quota metadata is unavailable"
        ) from exc

    # Return a string representation only; avoid assuming a stable dataframe schema.
    return {
        "provider": "Quantinuum Nexus",
        "authenticated": True,
        "submissionEnabled": False,
        "quotaMetadata": str(quotas),
        "nextStep": "Provider identity and quota visible; submission remains disabled pending reviewed circuit mapping and explicit approval.",
    }
