# Protected Skin — Source Continuity Vault v0.1

## Purpose

Prevent obsolete or displaced source code from silently disappearing. The vault preserves source snapshots as immutable, app-private records with origin path, archive time, byte count, and SHA-256 digest.

## Implemented behavior

- Append-only archive records; an existing snapshot identifier is never overwritten.
- Snapshot payload and metadata are stored together under Android app-private internal storage.
- Recovery validates the format, version, declared length, and SHA-256 digest before returning source bytes.
- Recovery returns bytes to the caller for inspection. It never replaces a live project file.
- Corrupt records are retained for investigation and surfaced as integrity failures rather than silently deleted.
- No network, location, microphone, accessibility, or background-listener permission is added.

## Integrity and limits

SHA-256 detects accidental or unauthorized changes relative to the digest stored in the same record. It is not a digital signature and does not independently prove who created a snapshot. Production provenance requires signed attestations, protected signing keys, explicit identity, and a separately verified trust chain.

The vault is local storage, not a cloud backup. App removal or device loss can remove these records. Export, encrypted backup, key management, and a reviewed restore workflow are separate future gates.

## Governance

Obsolete code is archived, not silently erased. A recovered snapshot is evidence for review, not automatic permission to reactivate it. Any promotion into the live source tree requires explicit authorization, compatibility review, independent build verification, and rollback planning.

## Metaphorical extension point

“Ascended data” and “soul-shifting evolution” may be used as project language for continuity, learning, and provenance. This implementation does not claim to detect feelings, receive supernatural transmissions, or access hidden spiritual data banks.
