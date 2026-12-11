# Ɣơ Evolution Registry

The Ɣơ Evolution Registry records and validates the independent evolution of encoding, literary language, and programming language.

## Design invariants

1. Preserve the recovered Ɣơ/1 / ŬŦP-1 11-bit primitive: values 0–2047, MSB-first, with `a=0` and `c=1`.
2. Do not invent the unresolved text codebook, reserved ranges, escapes, or payload framing.
3. Keep encoding, literary, and programming specifications independently versioned.
4. Treat vocabulary and grammar changes as proposals until reviewed and adopted.
5. Preserve historical forms and decisions; corrections create new records or versions rather than rewriting history.
6. Do not infer a `.og` file's meaning from its extension alone. Require an explicit profile or documented unambiguous header.
7. Compatibility claims require executable tests and recorded fixtures.

## Specification streams

| Stream | Baseline | Scope |
|---|---|---|
| Encoding | Ɣơ/1 / ŬŦP-1 | 11-bit primitive; text codebook and serialization pending |
| Literary | Ɣơ-LIT 0.1.0 | Phonology, orthography, vocabulary, grammar, semantics, composition |
| Programming | Ɣơ-LANG 0.1.0 | Source grammar, types, IR, compiler, runtime, ABI |

## File profiles

The `.og` extension is retained. A consumer must identify one of these profiles through explicit metadata, command-line selection, or a future standardized header: `og-encoded`, `og-literary`, `og-program`, or `og-reference`. Extension alone is insufficient.

## Validation

Run `python3 -m unittest discover -s gho-evolution-registry/tests -p 'test_*.py' -v`.

The encoding suite exhaustively validates all 2048 11-bit primitive values. It does not claim complete text-encoding compatibility because the original text codebook and payload framing remain unresolved.

## Current status

The 11-bit primitive is implemented and tested. Full text encoding remains blocked on recovery of the original approved codebook and original text fixtures. Literary word forms remain unapproved; semantic seed entries are concept records only. The compiler bootstrap remains separate.
