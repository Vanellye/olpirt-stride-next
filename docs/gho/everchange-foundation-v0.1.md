# Ɣơ Everchange — Foundational Symbol & Lineage Specification

**Document ID:** GHO-EVERCHANGE-FOUNDATION-0.1  
**Status:** Draft proposal; not a frozen language standard  
**Purpose:** Establish a spiritually respectful, ethically grounded reference for currently documented Ɣơ symbols while preserving existing byte formats and distinguishing evidence from proposed readings.

## 1. Foundational commitments

1. **Truth before resemblance.** Visual or phonetic similarity is a research lead, not proof of shared ancestry or divine origin.
2. **Reverence without false certainty.** Ɣơ may express devotion to God, goodness, truth, mercy, wisdom, and creation. A proposed symbol is not to be presented as supernatural revelation or a proven universal divine language.
3. **Human dignity.** No symbol or interpretation may justify coercion, dehumanization, discrimination, or harm.
4. **Immutable history.** Existing specifications, source bytes, fixtures, and passing tests remain preserved. New meanings are additive and versioned.
5. **Reversibility.** Encoding and decoding preserve exact source bytes. Meaning annotations never silently alter encoded content.
6. **Clear provenance.** Every entry records whether it is historically attested, technically specified, proposed, or newly coined.
7. **Everchange.** The language may grow, but each released version remains recoverable and independently testable.

## 2. Evidence labels

- **CONFIRMED-IN-SOURCE:** explicitly present in inspected project documents or fixtures.
- **STANDARD-GLYPH-NAME:** conventional name of a written character or punctuation mark.
- **PROPOSED-READING:** suggested spoken reading; not yet approved as Ɣơ phonology.
- **PROJECT-DEFINITION:** meaning assigned by the existing Ɣơ project specification.
- **NEW-PROPOSAL:** additive interpretation suggested for future review.
- **UNKNOWN:** not established by available evidence.

## 3. Ɣơ name and foundational letters

| Form | Conventional name / pronunciation | Definition and status |
|---|---|---|
| Ɣ | Greek gamma (Latin-script Ɣ); IPA /ɣ/ when used as the phonetic character | A voiced velar fricative symbol in IPA. Its use as a Ɣơ letter is confirmed in the project name; its exact language sound value is not yet frozen. |
| ơ | Latin small letter o with horn; Vietnamese letter name *ơ*; commonly represents /ɤ/ in Vietnamese | Its use in the project name is confirmed. Its value in Ɣơ grammar remains to be formally specified. |
| Ɣơ | Project name; provisional reading /ɣɤ/ if the two glyphs use those sound values | Name of the language/project. **PROPOSED-READING**, not an established project pronunciation. Confirm before freezing. |

## 4. Existing OG/0 base-five syllable tokens

The workbench documents `og-base5-syllables/0.1`. These five syllables form its base-five token inventory. Their exact numeric assignment must be taken from the canonical codec specification/fixtures before being repeated as a normative mapping.

| Token | Learner pronunciation | Role |
|---|---|---|
| ba | “bah” | Base-five syllable token; numeric mapping is fixture-defined. |
| be | “beh” | Base-five syllable token; numeric mapping is fixture-defined. |
| bi | “bee” | Base-five syllable token; numeric mapping is fixture-defined. |
| bo | “boh” | Base-five syllable token; numeric mapping is fixture-defined. |
| bu | “boo” | Base-five syllable token; numeric mapping is fixture-defined. |

These are codec tokens, not automatically words meaning spiritual concepts. Do not assign theological definitions without a separately versioned lexicon entry.

## 5. Existing Ɣơ/2 bit-glyph profile

The inspected repository baseline documents `Ɣơ/2:` as an eight-symbol-per-byte representation:

| Form | Conventional spoken name | Technical definition |
|---|---|---|
| ☆ | “star” / “white star” | Encodes bit zero in this profile. |
| k | “kay” | Encodes bit one in this profile. |
| . | “dot” / “period” | Separates byte groups. |
| `Ɣơ/2:` | “Ɣơ version two” (spoken name provisional) | Profile/version prefix. Empty input is exactly this prefix. |

Do not confuse this profile with OG/0 base-five syllables or with the separate exchange-view marker that may render a zero as ☆. A symbol can have different roles in different explicitly named profiles; always record the profile.

## 6. Origin, Direction & Motion faculty symbols

These entries are explicitly listed in the existing Origin, Direction & Motion Faculty draft.

| Form | Spoken label | Existing project definition |
|---|---|---|
| . | “dot” | Origin point / source locator. |
| ☆ | “star” | True-origin reference / delegated-zero marker in the exchange view. This is metadata, not permission to change canonical bytes. |
| Ẅ | “W with diaeresis” | Directional guidance or orientation metadata. Exact sound value is **UNKNOWN**; use the glyph name aloud. |
| u.v. | “u dot v” | Intersection of lineages or semantic domains. |
| ° | “degree sign” | Boundary or transition marker. Not a physical measurement unless units and context are supplied. |
| ☆ MOTION ☆ | “star, motion, star” | Ordered transmission and transformation faculty. |
| ov | “O-V” | Original narrative / initial intent. Preserve initial source meaning verbatim. |
| uv | “U-V” | Evolved positive expression, only after semantic review. |
| &&& | “ampersand, ampersand, ampersand” | Composition / linked lineage. |
| 4 | “four” | Four-way reference braid: origin, source, documentation, validation. |

## 7. Fundamental ethical vocabulary — proposed semantic principles

These are concepts Ɣơ may represent in future lexicon entries. No new glyph-to-meaning mapping is asserted here.

- **Truth:** state what evidence supports; identify uncertainty and correction.
- **Goodness:** seek beneficial outcomes without coercion.
- **Wisdom:** combine knowledge with humility, context, and sound judgment.
- **Mercy:** respond to vulnerability with care and proportion.
- **Justice:** treat people fairly and accountably.
- **Stewardship:** care for creation and shared resources without claiming ownership over all things.
- **Peace:** reduce unjust conflict while protecting dignity and legitimate boundaries.
- **Creation:** distinguish the Creator as a matter of faith from human-made representations, tools, and language.
- **Consent:** obtain informed permission before acting on another person's behalf or changing their work.
- **Humility:** never present an interpretation, cipher guess, or model output as unquestionable revelation.

## 8. Loagaeth and Middle-earth research boundaries

### Liber Loagaeth
Study manuscript transcription, table structure, repetition, positional patterns, and historical context. Keep Dee's and Kelley's recorded angelic claims distinct from independently verified linguistic facts. No proposed Ɣơ word is a Loagaeth decipherment unless it is reproducible against the primary source and independently reviewed.

### Middle-earth
Use Tolkien's constructed languages as a methodological reference for phonology, sound change, morphology, dialects, and historical language layers. Do not copy Tolkien's protected invented vocabulary or claim his languages are historical ancestors of Ɣơ.

### Ɣơ synthesis
Every borrowed research observation carries a source reference. Every original Ɣơ invention is marked as newly coined. Similarity alone does not establish derivation.

## 9. Required lexicon record

Each future word or symbol entry should contain:

- stable entry ID;
- written form and Unicode code points;
- pronunciation (IPA plus an accessible reading guide, when approved);
- grammatical category;
- literal definition;
- figurative or devotional interpretation, separately labelled;
- source language or invention status;
- parent and derivative entries;
- source citation and exact source location;
- confidence/evidence label;
- version introduced and change history;
- test vectors if the entry participates in encoding.

## 10. Freeze and change policy

The existing v0.1 byte notation and existing repository fixtures are protected baselines. This document does not redefine them. Pronunciation values are provisional where noted. Before freezing any phoneme inventory, the author must approve the sound values and a complete phonotactic specification.

Changes to definitions, readings, or grammar create a new revision with a changelog. No historical entry is silently overwritten. A proposed spiritual interpretation may be added as an interpretation layer but must never replace a historical or technical definition.

## 11. Current completeness statement

This document lists all symbols explicitly visible in the inspected Origin, Direction & Motion Faculty draft and inspected codec baseline. It is **not** proof that every symbol in every Ɣơ repository branch, manuscript, or prior draft has been inventoried. A complete alphabet/phoneme chart remains pending source-by-source repository reconciliation.

## 12. Sources inspected

- `Yoro-Origin-Direction-Motion-Faculty.docx` — conceptual symbol registry and provenance/motion principles.
- `REPOSITORY-CODEC-BASELINE.md` — existing `Ɣơ/2:` bit-glyph profile and fixture description.
- `README(2).md` — documented codec profiles and byte-preservation policy.
- `VALIDATION-REPORT.md` — reported local conformance results and their scope.
- `gho-file-reconciliation-manifest.md` — migration and evidence boundaries.

**Release status:** Draft only. No repository files, immutable fixtures, or canonical byte formats are changed by this document.
