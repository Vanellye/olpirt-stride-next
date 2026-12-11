# Ɣơ Genesis 1·3·11 Architecture

**Status:** design draft; non-normative across all three streams  
**Registry baseline:** Ɣơ Evolution Registry 0.1.x  
**Purpose:** unify governance while preserving independent encoding, literary, and programming specifications.

## 1 — One governed foundation

The expression

\[
1 = A \otimes B
\]

is a symbolic architecture, not an encoding equation. `A` represents the historical 8-bit byte-token profile recorded in the reference repository; `B` represents the 11-bit numeric primitive recorded in the Evolution Registry. They remain distinct profiles. The symbol `1` denotes shared governance, provenance, and validation—not a merged wire format.

The two historical definitions conflict in authority claims. This architecture preserves both evidence sets and does not choose a canonical winner.

## 3 — Three independent streams

1. **Ɣơ-ENC:** encoding, serialization, decoding, and profile compatibility.
2. **Ɣơ-LIT:** orthography, phonology, vocabulary, grammar, semantics, and literary composition.
3. **Ɣơ-LANG:** source syntax, types, intermediate representation, compiler, runtime, and ABI.

Each stream is versioned independently. A proposal affecting multiple streams must include separate impact and compatibility reviews.

## 11 — Shared architectural principles

1. Identity
2. Provenance
3. Alphabet
4. Units
5. Grammar
6. Semantics
7. Transformation
8. Compatibility
9. Validation
10. Compilation
11. Evolution

## 33 — Responsibility matrix

The machine-readable matrix is in `architecture-33.json`. It defines one responsibility cell for each combination of three streams and eleven principles. Cell identifiers are stable within this draft: `ENC-01..11`, `LIT-01..11`, and `LANG-01..11`.

The matrix is a planning and review index. It does not create encoding symbols, approve vocabulary, or ratify programming syntax.

## Profile-selection invariant

A consumer must receive an explicit profile: `og-encoded`, `og-literary`, `og-program`, or `og-reference`. The `.og` extension and shared visible prefix alone are insufficient to select a decoder. An absent or unknown profile must fail closed.

## Acceptance gates

- Preserve both historical encoding sources and their hashes.
- Exhaustively test the 11-bit primitive independently.
- Add exhaustive 8-bit reference-profile tests without silently declaring it canonical.
- Reject missing and unknown profile selection.
- Keep text-codec compatibility blocked until original text fixtures, codebook, and framing evidence are recovered.
- Keep literary forms proposed until human review.
- Reconcile the existing compiler bootstrap before declaring Ɣơ-LANG normative.
- Require passing tests and recorded evidence before any compatibility or release claim.

## Non-goals

This draft does not merge the 8-bit and 11-bit formats, infer missing text assignments, invent historical golden fixtures, promote concept records to words, or declare a final canonical encoding.
