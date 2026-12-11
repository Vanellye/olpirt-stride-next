# Ɣơ Evolution Registry

The Ɣơ Evolution Registry records and validates the independent evolution of the encoding, literary language, and programming language.

## Design invariants

1. Preserve the established Ɣơ/1 encoding baseline and its reversible byte notation. Never silently change a byte assignment, decoder rule, or historical artifact.
2. Keep encoding, literary, and programming specifications independently versioned.
3. Treat vocabulary and grammar changes as proposals until reviewed and adopted.
4. Preserve historical forms and decisions; corrections create new records or versions rather than rewriting history.
5. Do not infer the meaning of a `.og` file from its extension alone. Require an explicit profile or a documented unambiguous header.
6. A programming-language change cannot redefine literary meanings; a literary-language change cannot alter encoded data.
7. Compatibility claims require executable tests and recorded fixtures.

## Specification streams

| Stream | Baseline | Scope |
|---|---|---|
| Encoding | Ɣơ/1 | UTF-8 envelope, byte notation, reversible decoding |
| Literary | Ɣơ-LIT 0.1.0 | Phonology, orthography, vocabulary, grammar, semantics, composition |
| Programming | Ɣơ-LANG 0.1.0 | Source grammar, types, IR, compiler, runtime, ABI |

These identifiers establish independent draft histories; they do not imply that every feature is implemented.

## File profiles

The `.og` extension is retained. A consumer must identify one of these profiles through explicit metadata, command-line selection, or a future standardized header:

- `og-encoded`
- `og-literary`
- `og-program`
- `og-reference`

Ambiguous or missing profile information must produce a clear diagnostic, not a guessed interpretation.

## Evolution lifecycle

`proposed → experimental → reviewed → adopted`

Additional states: `historical`, `deprecated`, and `reintroduced`. State changes must be recorded with rationale, evidence, author, date, and affected specification version.

## Validation

Run:

```sh
python3 -m unittest discover -s gho-evolution-registry/tests -p 'test_*.py' -v
```

The initial automated suite validates registry structure and cross-stream isolation. It deliberately does not claim byte-level compatibility until authoritative Ɣơ/1 mapping fixtures are checked into the repository.

## Current status

This is the first registry foundation. Literary word forms remain unapproved; semantic seed entries are concept records only. The existing compiler bootstrap remains a separate implementation and must be reconciled against the programming specification in a later review.
