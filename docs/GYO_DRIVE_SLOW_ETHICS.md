# Ɣơ Drive Slow — implementation ethics

Status: normative engineering policy; not executable Ɣơ source.

The current bootstrap specification defines UTF-8 `.go` source files and a deliberately small grammar. It does not yet define a separate `.og` grammar, boolean type, conditional control flow, capability type, or effect system. Therefore this document must not be presented as compiled `.og` enforcement. A future language milestone may encode these rules in typed Ɣơ-IR once those constructs are specified.

## Invariants

1. Human purpose remains primary. Automation may propose, inspect, validate, and explain; consequential actions require explicit human approval.
2. Evidence precedes claims. Distinguish source inspection, static validation, compilation, object emission, device connection, and hardware execution.
3. Uncertainty is visible. Unknown target identity, unreachable networks, absent toolchains, and incomplete test results remain explicit blockers.
4. Least privilege is default. Read-only discovery is the default hardware capability. Network reachability never implies authorization to write.
5. Consent is specific and revocable. Memory, analytics, voice, device control, and retention are separate decisions. Defaults remain off.
6. Provenance is retained. Consent events, compiler outputs, device identities, approvals, and test evidence are auditable.
7. No secret material in source control. SIM PINs, VPN private keys, API tokens, and passwords remain in protected device storage.
8. No hidden side effects. Plan/check modes do not install packages, alter routes, activate hardware, or execute experiments.
9. Companion safety is preserved. Existing companion identities remain stable; autonomous physical actions and external device control remain disabled absent separate, explicit safety review.
10. Reversibility is preferred. Use feature branches, atomic persistence, idempotent retries, and documented recovery paths.

## Ɣơ implementation boundaries

- The frontend must reject unsupported constructs rather than silently reinterpret them.
- Typed Ɣơ-IR must carry enough effect/capability metadata before adding privileged host or network operations.
- The C++ and direct LLVM backends must preserve the same authorization semantics.
- An operation that can mutate a device must require an explicit capability argument and a verifiable approval record.
- The compiler must not manufacture approvals or infer them from a source comment, environment variable, branch name, or network connection.

## DIG checkpoints

For each implementation, record:
- input source and revision;
- toolchain and target identity;
- validation command and exit status;
- artifact path and cryptographic digest when produced;
- approval record for any consequential action;
- explicit list of actions not performed.

## Current status

The CANIS consent ledger and Lab Doorway network preflight are implemented as initial foundations. They require test execution and review before being treated as release-ready. ARTIQ access remains read-only and target-unverified. No Lab Doorway hardware has been purchased or commissioned.
