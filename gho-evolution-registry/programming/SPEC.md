# Ɣơ Programming Language Specification

**Stream:** Programming  
**Version:** Ɣơ-LANG 0.1.0  
**Status:** evolving bootstrap draft

## Scope

This stream governs executable source syntax, lexical rules, type system, intermediate representation, compiler backends, runtime, standard library, ABI, and platform interfaces.

## Existing implementation relationship

The repository already contains a compiler bootstrap described in `docs/GYO_LANGUAGE_SPEC.md` and implemented in `tools/gyoc.py`. That bootstrap includes functions, immutable bindings, integer types and literals, arithmetic, calls, return statements, a typed intermediate representation, and C++/LLVM emission.

The bootstrap is implementation evidence, not proof that the entire Ɣơ language is complete. Reconciliation must identify differences between this registry specification and the existing compiler contract before either is declared authoritative.

## Independence rule

Programming syntax and identifiers do not define literary pronunciation or meaning. Compiler changes must not silently change the encoding or literary streams.

## File profile

Use explicit `og-program` profile metadata for source files using the `.og` extension. The current compiler's fixture and source-extension behavior must be reconciled with this profile before automatic profile detection is introduced.

## Compatibility requirements

- Lexer and parser regression tests.
- Type-checking and diagnostic tests.
- Intermediate representation stability tests where promised.
- Backend output validation, including compilation and execution equivalence when toolchains are available.
- ABI and platform compatibility tests against declared targets.
- Existing `.og` fixtures must remain interpretable under their explicitly declared profile.

## Version history

- **Ɣơ-LANG 0.1.0** — initial registry stream; compiler bootstrap is tracked as an existing implementation requiring reconciliation.
