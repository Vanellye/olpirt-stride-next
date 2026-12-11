# Ɣơ Encoding Specification

**Stream:** Encoding  
**Baseline:** Ɣơ/1  
**Status:** baseline preservation record; detailed mapping verification pending

## Purpose

Define the stable, reversible representation of Ɣơ data. Encoding is not the literary language and is not the programming language.

## Preserved baseline

The established draft baseline records:

- UTF-8 byte transport.
- Header notation: `Ɣơ/1:`.
- A vowel inventory and consonant inventory as documented in the originating v0.1 specification.
- Byte notation formed from a high-nibble vowel component and a low-nibble consonant component.
- Strict reversible decoding.

The exact authoritative nibble-to-symbol table and canonical golden byte vectors must be imported from the original v0.1 source before claiming complete byte-level conformance. This registry intentionally does not invent or reconstruct missing assignments.

## Normative preservation rule

No existing byte assignment, header interpretation, or decoding behavior may be changed in place. Any new encoding generation or extension must have a distinct version identifier, explicit mapping, migration rules, and tests proving the Ɣơ/1 fixtures still decode identically.

## File profile

Use explicit `og-encoded` profile metadata when a `.og` file contains encoded data. Extension alone is insufficient to identify the profile.

## Required conformance tests

1. Decode every authoritative Ɣơ/1 golden fixture.
2. Re-encode decoded content and compare bytes exactly.
3. Reject malformed and incomplete sequences deterministically.
4. Verify UTF-8 handling and header validation.
5. Run legacy fixtures against every proposed decoder release.

## Version history

- **Ɣơ/1** — established draft baseline; retained without reinterpretation.
- **Registry 0.1.0** — documents invariants; exact mapping fixtures remain a prerequisite for full automated conformance.
