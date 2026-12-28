# 7'OG Seven-Gate Multidimensional Build Plan

Status: staged engineering plan. A matrix cell is not a passed gate until its named evidence exists.

## Build model

Move from one linear build to seven independently testable gate packages, each evaluated across five dimensions:

1. **Offline** — deterministic fixtures and no-network operation.
2. **Termux/device** — Android aarch64 user-space compatibility and explicit permission boundaries.
3. **Upstream** — real endpoint reachability and transport behavior.
4. **Cryptographic** — identity, key agreement, signatures, replay handling and key custody.
5. **Evidence/release** — provenance, independent verification, human approval and rollback.

The dimensions are independent evidence lanes, not interchangeable substitutes. For example, an offline test cannot prove carrier reachability, and a successful HTTPS request cannot prove authenticated peer enrollment.

## Seven gates

| Gate | Package | Required evidence | Safe fallback |
|---|---|---|---|
| OG-1 | Source and provenance | Schema validation, immutable source observation, digest verification, calibration metadata | Use clearly labeled synthetic fixtures; do not call them sensor readings |
| OG-2 | Signal normalization | UV band/unit/range validation, uncertainty propagation, versioned envelope | Reject invalid measurements; preserve original payload |
| OG-3 | Runtime and capability | Node/runtime checks, architecture check, adapter capability negotiation, no-root operation | Disable unsupported adapter; retain offline mode |
| OG-4 | Transport and reachability | DNS, TCP, TLS validation, endpoint health, cellular attribution where available | Queue locally; do not claim live delivery |
| OG-5 | Peer identity and quantum-resistant crypto | Pinned peer identity, certificate validation, hybrid KEM, signed peer proof, persistent replay rejection | Refuse enrollment; retain prior trusted identity for rollback |
| OG-6 | Resilience and recovery | Disconnect/reconnect, delayed delivery, duplicate rejection, bounded queues, rollback test | Quarantine failed adapter and preserve evidence |
| OG-7 | Release and deployment | Independent build verification, CI, threat review, rights/consent checks, human approval, operator authorization | Remain draft; no production promotion |

## Matrix execution rules

- Build each gate package independently; connect packages only through versioned contracts.
- Run offline and static validation first. Run device tests only where the device permissions allow them.
- Run upstream and cellular tests only against authorized endpoints and with explicit transport attribution.
- Treat standardized post-quantum cryptography as cryptographic protection, not as proof of quantum networking, physical spectrum, or carrier service.
- Never bypass identity, consent, human approval, spectrum authorization, or release review to clear a blocker.
- On failure, ablate the failing adapter from the test composition, preserve the failure artifact, and continue other independent lanes. Do not remove the gate itself.
- A gate is green only when all required dimensions for that gate have evidence. Mark inapplicable dimensions explicitly with a reason; never silently skip them.

## Tonight's execution order

**Parallel lane A — soft work:** contracts, fixtures, provenance, test vectors, threat model, operator runbook.

**Parallel lane B — hard work:** Node/Termux preflight, local OTI status, HTTPS/DNS/TLS reachability, CI diagnosis, authenticated peer tests once authorized endpoint and identity are available.

**Integration:** reconcile lane outputs at each gate; no promotion based solely on one lane.

## Current known evidence

- The UV bridge software contract and fixture tests are committed on the parent branch.
- Termux package download and a GitHub HTTPS response have been observed.
- The screenshots do not establish which network bearer carried the HTTPS request.
- Termux cannot inspect kernel netlink interfaces in the current unrooted configuration; use Android-supported connectivity information instead.
- No live 7'OG authenticated peer handshake has been demonstrated.
- PR #27 CI has not yet supplied successful job-level evidence.
