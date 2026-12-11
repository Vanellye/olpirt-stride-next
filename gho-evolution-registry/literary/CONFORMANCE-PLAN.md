# Ɣơ Literary Conformance Plan

**Stream:** Ɣơ-LIT  
**Target baseline:** 0.1.x  
**Status:** test plan; not a ratified grammar

## Purpose

Turn the existing literary draft into a verifiable specification without inventing canonical word forms, pronunciation, or grammatical rules.

## Preserved inputs

- The current vowel and consonant inventories remain draft source material.
- Semantic seed records remain concept-only unless a reviewed proposal supplies a form.
- Existing vocabulary lifecycle states remain governed by `registry/evolution-policy.md`.
- Literary files require the explicit `og-literary` profile.

## Required conformance layers

| Layer | Testable contract | Current state |
|---|---|---|
| Orthographic inventory | Exact approved code-point inventory and ordering | Draft inputs only |
| Unicode policy | Explicit normalization, case, and malformed-input behavior | Not ratified |
| Phonotactics | Allowed syllable and sound sequences | Not ratified |
| Lexicon | Unique stable IDs; explicit proposal/adoption status | Seed records exist |
| Morphology | Reproducible derivation and inflection rules | Not ratified |
| Syntax | Word order and clause construction | Not ratified |
| Semantics | Definitions, examples, and relation integrity | Concept-only seeds |
| Literary forms | Meter, rhythm, register, and composition constraints | Exploratory |

## Acceptance sequence

1. Freeze source inventories with provenance and code-point-level fixtures.
2. Approve orthographic normalization and strictness rules.
3. Propose phonotactics with positive and negative fixtures.
4. Add vocabulary forms only through reviewed proposal records.
5. Define morphology and syntax independently, each with versioned examples.
6. Validate semantic relations and detect collisions.
7. Promote only reviewed forms; automated tests must never adopt vocabulary.
8. Publish a compatibility matrix for each Ɣơ-LIT version.

## Non-goals

This plan does not select headwords, pronounce seed concepts, infer grammar from symbolism, or treat proposed literary language as an encoding table.
