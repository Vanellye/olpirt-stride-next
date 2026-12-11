# Ɣơ-LANG Bootstrap Reconciliation

**Registry stream:** Ɣơ-LANG 0.1.0  
**Existing implementation evidence:** `docs/GYO_LANGUAGE_SPEC.md` and `tools/gyoc.py`  
**Status:** reconciliation record; no compiler behavior changed

## Observed bootstrap contract

The existing language specification records:

- UTF-8 `.go` source files for the current bootstrap.
- `fn` functions, immutable `let` bindings, `i32` and `i64`, integer literals, arithmetic, calls, and return statements.
- A shared frontend and typed Ɣơ-IR.
- C/C++ emission and LLVM IR emission.
- A draft `GY_ABI_0` contract and target integration goals.

The inspected `tools/gyoc.py` source contains a lexer, parser, typed expression inference, C++ emitter, and textual LLVM IR emitter. Emitting LLVM IR text is not the same as producing and linking a native object file. No claim of completed native-object generation is made here.

## Reconciliation gaps

| Topic | Registry draft | Existing bootstrap evidence | Required decision |
|---|---|---|---|
| Source extension | `.og` with explicit `og-program` profile | `.go` source in bootstrap specification | Define migration/alias policy; do not auto-detect by suffix |
| Frontend | General language stream | Concrete lexer/parser subset | Publish grammar and negative fixtures |
| Types | Stream-level type system | `i32`, `i64` bootstrap subset | Specify overflow, signedness, and coercion rules |
| IR | Compiler-neutral representation | Typed AST/IR serializer | Freeze schema and compatibility policy |
| C/C++ backend | Backend contract | C++ emitter exists | Compile emitted source and compare behavior |
| LLVM backend | Direct native backend goal | LLVM IR text emitter exists | Verify IR validity, then object emission/linking separately |
| ABI | Independent versioned contract | Draft `GY_ABI_0` | Add ABI conformance fixtures and target evidence |
| Runtime | Separate runtime contract | No complete runtime claim | Specify only after execution model is reviewed |

## Required tests

1. Lexer token inventory, invalid characters, and source-location diagnostics.
2. Parser positive and negative fixtures for every supported construct.
3. Type-checking tests for symbols, calls, parameter counts, return types, and integer boundaries.
4. Stable IR schema snapshots with explicit IR versioning.
5. C++ backend compilation and execution equivalence against expected outputs.
6. LLVM IR parsing/verification, then object generation and linking as separate gates.
7. ABI symbol, width, calling-convention, and target compatibility checks.
8. Explicit `og-program` profile selection; `.og` or `.go` extension alone must not silently select a decoder or compiler mode.

## Release boundary

The bootstrap is implementation evidence for a subset, not proof of a complete Ɣơ language or production-ready native backend. Preserve the existing compiler and fixtures while the registry contract is reconciled. No changes to `tools/gyoc.py`, `docs/GYO_LANGUAGE_SPEC.md`, or existing compiler behavior are included in this milestone.
