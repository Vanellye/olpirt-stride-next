# Evolution and Change-Control Policy

## Authority and boundaries

The registry is the index of record for versioned Ɣơ specifications, proposals, decisions, and compatibility evidence. Each stream owns its own normative rules:

- **Encoding** owns byte assignments, serialization, decoding, and encoded-file profiles.
- **Literary** owns phonology, orthography, lexicon, grammar, semantics, and literary conventions.
- **Programming** owns source syntax, type rules, intermediate representations, compiler behavior, runtime, and ABI.

A proposal affecting more than one stream must identify each affected stream and include a separate compatibility assessment for each.

## Vocabulary lifecycle

1. **proposed** — submitted, not normative.
2. **experimental** — available for testing; not guaranteed stable.
3. **reviewed** — reviewed for sound, form, meaning, conflicts, and evidence.
4. **adopted** — normative for the stated literary version.
5. **historical** — retained for historical interpretation.
6. **deprecated** — discouraged, with replacement guidance where available.
7. **reintroduced** — restored with an explicit record of its earlier history.

No automated process may promote a term to adopted without human review.

## Required proposal fields

Every proposal records a stable ID, stream, kind, status, date, rationale, author or submitting process, affected versions, and compatibility notes. Vocabulary proposals additionally record concept, proposed form (if any), pronunciation, grammatical category, definition, examples, semantic relations, and review notes. Unknown fields remain explicitly unknown; they must not be fabricated.

## Versioning

Use semantic versioning independently per stream:

- MAJOR: incompatible normative change.
- MINOR: backward-compatible normative additions.
- PATCH: clarifications or corrections that do not change normative behavior.

Experimental records may carry draft labels and must not be presented as adopted standard forms.

## Preservation

Never overwrite an adopted or historical record to make a new form appear original. Supersede it with a linked record and preserve the prior definition, examples, and version scope.

## Compatibility gates

- Encoding: byte-for-byte round-trip and legacy fixture tests.
- Literary: parser/orthography checks where defined, plus lexicon collision and semantic-reference checks.
- Programming: lexer/parser/type-checker/backend tests and declared ABI compatibility checks.
- Cross-stream: verify that changes in one stream do not mutate another stream's normative artifacts.

## Release gate

A release must include a change log, updated version metadata, test results, migration notes for breaking changes, and explicit unresolved risks. Failing or missing tests block a compatibility claim.
