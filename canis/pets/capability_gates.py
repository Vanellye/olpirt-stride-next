"""Fail-closed capability policy for staged CANIS/Genesis 38 activation.

Registry approval is not runtime activation. This module records requested
capabilities but never enables them implicitly. External device actions require
a fresh, per-action human confirmation even after a capability is granted.
"""
from __future__ import annotations

from dataclasses import dataclass, asdict
from enum import Enum
from typing import Iterable


class Capability(str, Enum):
    LIVE_ACTIVATION = "live_activation"
    AUTONOMOUS_ACTIONS = "autonomous_actions"
    PERSISTENT_MEMORY = "persistent_memory"
    ANALYTICS = "analytics"
    EXTERNAL_DEVICE = "external_device_permissions"


class GateError(ValueError):
    pass


@dataclass(frozen=True)
class CapabilityGrant:
    pet_id: str
    capability: Capability
    reviewer_id: str
    purpose: str
    expires_at: str
    constraints: tuple[str, ...]


@dataclass(frozen=True)
class CapabilityState:
    pet_id: str
    registry_approved: bool
    live_activated: bool = False
    autonomous_actions: bool = False
    persistent_memory: bool = False
    analytics: bool = False
    external_device_permissions: bool = False


def initial_state(pet_id: str, registry_approved: bool) -> CapabilityState:
    if not isinstance(pet_id, str) or not pet_id.strip():
        raise GateError("pet_id required")
    # Registry approval is deliberately not propagated to runtime permissions.
    return CapabilityState(pet_id=pet_id, registry_approved=bool(registry_approved))


def validate_grant(grant: CapabilityGrant, *, registry_approved: bool) -> None:
    if not registry_approved:
        raise GateError("registry review must be approved before capability review")
    if not grant.pet_id.strip() or not grant.reviewer_id.strip():
        raise GateError("pet and reviewer identities are required")
    if not grant.purpose.strip() or not grant.expires_at.strip():
        raise GateError("purpose and expiry are required")
    if grant.capability == Capability.EXTERNAL_DEVICE:
        normalized = tuple(item.strip().lower() for item in grant.constraints if item.strip())
        if len(normalized) != len(grant.constraints):
            raise GateError("external device constraints must be non-empty")
        if any("unrestricted" in item or "all devices" in item for item in normalized):
            raise GateError("unrestricted device access is prohibited")
        if not any(item.startswith("device:") and len(item) > len("device:") for item in normalized):
            raise GateError("external device grants must identify a specific device")
        if not any(item.startswith("action:") and len(item) > len("action:") for item in normalized):
            raise GateError("external device grants must identify a specific action")
    if grant.capability == Capability.AUTONOMOUS_ACTIONS:
        if not grant.constraints:
            raise GateError("autonomous actions require a narrow action allow-list")
        blocked = ("feeding", "medication", "vehicle", "door lock", "unlock", "purchase")
        if any(word in item.lower() for item in grant.constraints for word in blocked):
            raise GateError("high-impact physical or financial actions are not eligible for autonomy")
    if grant.capability == Capability.PERSISTENT_MEMORY:
        required = {"explicit_opt_in", "view_export_delete", "retention_limit", "encryption_at_rest"}
        if not required.issubset(set(grant.constraints)):
            raise GateError("persistent memory requires opt-in, user controls, retention and encryption")
    if grant.capability == Capability.ANALYTICS:
        required = {"explicit_opt_in", "data_minimization", "aggregation", "opt_out"}
        if not required.issubset(set(grant.constraints)):
            raise GateError("analytics requires opt-in, minimization, aggregation and opt-out")


def apply_grant(state: CapabilityState, grant: CapabilityGrant) -> CapabilityState:
    """Return a candidate state after validating a separately approved grant.

    This pure function does not persist or apply permissions to a runtime.
    """
    validate_grant(grant, registry_approved=state.registry_approved)
    if grant.pet_id != state.pet_id:
        raise GateError("grant pet_id does not match state")
    values = {
        Capability.LIVE_ACTIVATION: "live_activated",
        Capability.AUTONOMOUS_ACTIONS: "autonomous_actions",
        Capability.PERSISTENT_MEMORY: "persistent_memory",
        Capability.ANALYTICS: "analytics",
        Capability.EXTERNAL_DEVICE: "external_device_permissions",
    }
    return CapabilityState(**{
        **asdict(state),
        values[grant.capability]: True,
    })


def require_per_action_confirmation(capability: Capability) -> bool:
    """Device operations always need per-action confirmation."""
    return capability == Capability.EXTERNAL_DEVICE
