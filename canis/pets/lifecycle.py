"""Versioned, human-reviewed CANIS companion proposal lifecycle.

Drafts remain proposals. Approval creates a signed-off ledger record but does
not automatically register, activate, or grant capabilities to a companion.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any

from canis.pets.factory import PetDraft
from canis.pets.factory import ARCHETYPES

STATES = {"pending_approval", "approved", "rejected"}
FIELDS = {"proposal_id", "version", "draft", "state", "reviewer_id", "decision_reason", "previous_hash", "record_hash"}
GENESIS = "0" * 64


class ProposalError(ValueError):
    pass


def canonical(value: Any) -> bytes:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()


def validate_draft_data(draft: dict) -> dict:
    required = {"draft_id", "name", "archetype", "personality", "accessibility",
                "memory_consent", "analytics_consent", "autonomous_actions",
                "external_device_control", "status"}
    if not isinstance(draft, dict) or set(draft) != required:
        raise ProposalError("Invalid draft fields")
    if not isinstance(draft["name"], str) or not draft["name"].strip():
        raise ProposalError("Companion name required")
    if draft["archetype"] not in ARCHETYPES:
        raise ProposalError("Unknown archetype")
    if draft["status"] != "pending_approval":
        raise ProposalError("Only pending proposals may enter review")
    for key in ("memory_consent", "analytics_consent", "autonomous_actions", "external_device_control"):
        if type(draft[key]) is not bool:
            raise ProposalError(f"{key} must be boolean")
    if draft["memory_consent"] or draft["analytics_consent"] or draft["autonomous_actions"] or draft["external_device_control"]:
        raise ProposalError("Initial proposal lifecycle requires privacy and physical actions disabled")
    return dict(draft)


def _record(proposal_id, version, draft, state, reviewer_id, reason, previous_hash):
    body = {"proposal_id": proposal_id, "version": version, "draft": draft, "state": state,
            "reviewer_id": reviewer_id, "decision_reason": reason, "previous_hash": previous_hash}
    return {**body, "record_hash": hashlib.sha256(canonical(body)).hexdigest()}


def verify_ledger(path: str | Path) -> list[dict]:
    path = Path(path)
    if not path.exists():
        return []
    records, previous, versions = [], GENESIS, {}
    for line_no, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        try:
            item = json.loads(line)
            if set(item) != FIELDS:
                raise ValueError("invalid fields")
            proposal_id, version = item["proposal_id"], item["version"]
            if not isinstance(proposal_id, str) or not proposal_id or type(version) is not int or version < 1:
                raise ValueError("invalid proposal identity/version")
            if version != versions.get(proposal_id, 0) + 1:
                raise ValueError("proposal version is not sequential")
            draft = validate_draft_data(item["draft"])
            expected = _record(proposal_id, version, draft, item["state"], item["reviewer_id"],
                               item["decision_reason"], previous)
            if item != expected:
                raise ValueError("hash chain mismatch")
            if item["state"] not in STATES:
                raise ValueError("invalid state")
            if version == 1 and item["state"] != "pending_approval":
                raise ValueError("first version must be pending")
            if version > 1:
                prior = next(x for x in reversed(records) if x["proposal_id"] == proposal_id)
                if prior["state"] != "pending_approval":
                    raise ValueError("terminal proposal cannot be revised")
                if item["state"] not in {"approved", "rejected"}:
                    raise ValueError("review decision must be approved or rejected")
                if not isinstance(item["reviewer_id"], str) or not item["reviewer_id"].strip():
                    raise ValueError("reviewer identity required")
                if not isinstance(item["decision_reason"], str) or not item["decision_reason"].strip():
                    raise ValueError("decision reason required")
            records.append(item)
            versions[proposal_id] = version
            previous = item["record_hash"]
        except Exception as exc:
            raise ProposalError(f"ledger verification failed at line {line_no}: {exc}") from exc
    return records


def append_record(path: str | Path, record: dict) -> dict:
    path = Path(path)
    records = verify_ledger(path)
    previous = records[-1]["record_hash"] if records else GENESIS
    if record["previous_hash"] != previous:
        raise ProposalError("ledger changed; retry from latest version")
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("ab") as stream:
        stream.write(canonical(record) + b"\n")
        stream.flush()
        import os
        os.fsync(stream.fileno())
    return record


def create_proposal(path: str | Path, draft: PetDraft) -> dict:
    data = validate_draft_data({
        "draft_id": draft.draft_id, "name": draft.name, "archetype": draft.archetype,
        "personality": draft.personality, "accessibility": draft.accessibility,
        "memory_consent": draft.memory_consent, "analytics_consent": draft.analytics_consent,
        "autonomous_actions": draft.autonomous_actions, "external_device_control": draft.external_device_control,
        "status": draft.status,
    })
    records = verify_ledger(path)
    proposal_id = "canis-proposal-" + hashlib.sha256(draft.draft_id.encode()).hexdigest()[:20]
    if any(x["proposal_id"] == proposal_id for x in records):
        raise ProposalError("proposal already exists")
    previous = records[-1]["record_hash"] if records else GENESIS
    return append_record(path, _record(proposal_id, 1, data, "pending_approval", "", "", previous))


def review_proposal(path: str | Path, proposal_id: str, decision: str, reviewer_id: str, reason: str) -> dict:
    if decision not in {"approved", "rejected"}:
        raise ProposalError("decision must be approved or rejected")
    if not isinstance(reviewer_id, str) or not reviewer_id.strip():
        raise ProposalError("reviewer identity required")
    if not isinstance(reason, str) or not reason.strip():
        raise ProposalError("decision reason required")
    records = verify_ledger(path)
    prior = next((x for x in reversed(records) if x["proposal_id"] == proposal_id), None)
    if prior is None:
        raise ProposalError("unknown proposal")
    if prior["state"] != "pending_approval":
        raise ProposalError("proposal is already terminal")
    return append_record(path, _record(proposal_id, prior["version"] + 1, prior["draft"], decision,
                                        reviewer_id.strip(), reason.strip(),
                                        records[-1]["record_hash"] if records else GENESIS))
