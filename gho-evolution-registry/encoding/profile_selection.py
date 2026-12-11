"""Fail-closed selection for explicit .og document profiles.

This selects a declared document class only. It does not infer a wire format
from the .og suffix or the shared Ɣơ/1: prefix.
"""
PROFILES = ("og-encoded", "og-literary", "og-program", "og-reference")


class ProfileSelectionError(ValueError):
    """Raised when a document profile is missing or unsupported."""


def resolve_profile(profile):
    if profile is None or profile == "":
        raise ProfileSelectionError("an explicit .og profile is required")
    if not isinstance(profile, str):
        raise ProfileSelectionError("profile must be a string")
    if profile not in PROFILES:
        raise ProfileSelectionError("unsupported .og profile: " + profile)
    return profile
