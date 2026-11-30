# Ɣơ .og Source Ethics

The `.og` extension is the canonical source-file extension for Ɣơ. The current bootstrap accepts the same deliberately restricted grammar as existing `.go` fixtures; `.go` remains supported during migration.

## Source rules

- Prefer explicit types and small, reviewable functions.
- Keep parsing, typed IR, code generation, linking, and execution as separate claims and stages.
- Do not place credentials, SIM PINs, private keys, access tokens, or personal secrets in source.
- Do not treat comments, source annotations, or compiler flags as authorization.
- Do not add hidden network access, persistent storage, device writes, or autonomous physical actions to ordinary expressions.
- Unsupported syntax must produce a source-located diagnostic, not be silently ignored.
- Deterministic IR and backend output should be reproducible from the same source revision and toolchain.
- A generated artifact is not permission to execute it on a connected device.

## Capability boundary

The current bootstrap grammar has no effect or capability type system. Therefore privileged operations are not part of the language subset. Before adding them, specify typed effect annotations, explicit capability parameters, human approval records, revocation semantics, and equivalent enforcement in both native backends.

## Drive Slow

1. Inspect the source and its revision.
2. Type-check and serialize Ɣơ-IR.
3. Emit each backend independently.
4. Compile and inspect native objects.
5. Link only against approved ABI contracts.
6. Execute in an isolated test environment.
7. Require separate authorization before device or network side effects.

The ethics described here are normative documentation until the compiler implements and tests the corresponding enforcement mechanisms.
