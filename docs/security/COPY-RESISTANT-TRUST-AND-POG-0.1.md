# 7'OG Copy-Resistant Trust and Permission Oblation Gate — 0.1

**Status:** DESIGN / ISOLATED FEATURE BRANCH  
**Branch:** `feature/7og-copy-resistant-trust-and-permission-ablation`  
**Parent:** RRS runtime candidate `613357ea409ef50bffb978cfb189ea660ad08b4b`  
**Operational effect:** NONE. This specification does not unfreeze Gate C, enable a route, enroll a device, grant credentials, execute code, or authorize deployment.

## 1. Objective and limits

Build trust that survives copying, tampering, stale approvals, compromised peers, and uncertain provenance.

Literal unclonability is not a software property. Source code and binaries can be copied. The enforceable objective is **non-transferable trust**: a copied artifact does not inherit the original device identity, private keys, grants, enrollment, signing authority, or release authorization.

Security claims must be scoped:
- Integrity means a digest/signature matches the measured bytes.
- Authenticity means a verified identity signed a statement.
- Authorization means that identity was granted this specific action and scope.
- Provenance means the artifact's source and build process are evidenced.
- Trust is a policy decision over all of the above; no single hash, signature, tag, CI badge, or model response establishes it alone.

## 2. Non-negotiable invariants

1. Human authority: consequential changes require explicit, scoped, expiring human authorization.
2. Least privilege: read, write, build, sign, enroll, route, release, and deploy are separate capabilities.
3. Fail closed: missing, stale, conflicting, revoked, malformed, or unverifiable evidence denies the consequential action.
4. Preserve originals: no destructive remediation, history rewrite, silent replacement, or evidence deletion.
5. No self-authorization: a device, agent, workflow, adapter, or Martian cannot grant itself authority.
6. No covert actuation: detection and alerts never directly authorize process termination, credential revocation, network changes, publication, or deployment.
7. Explainable findings: classify as FACT, HEURISTIC, HYPOTHESIS, or UNKNOWN; a detector cannot infer human intent from an anomaly.
8. Recoverability: every approved mutation has a base identity, bounded patch, backup/checkpoint, and tested rollback plan.
9. Privacy: minimize collection; never log private keys, bearer tokens, passwords, recovery codes, or unnecessary personal data.
10. Separation of duties: observer, containment controller, builder, signer, and release approver use distinct identities and scoped permissions.

## 3. Permission Oblation Gate (POG)

POG is an authorization enforcement layer, not a punitive mechanism. Unauthorized requests are denied and recorded; they are not allowed to consume or alter permissions they do not possess.

### Request envelope

Every protected request carries:
- request_id and unique nonce;
- authenticated principal and device-key identifier;
- action, resource, destination, and requested capability;
- policy version and policy digest;
- issued_at, expires_at, and clock-quality metadata;
- consent/approval reference when required;
- payload digest and provenance reference.

### Decision procedure

1. Parse strictly; reject unknown fields where the schema requires closed objects.
2. Authenticate the principal and prove possession of its enrolled key with a fresh challenge.
3. Verify the device certificate/attestation where supported and check revocation.
4. Validate nonce uniqueness, expiry, policy version, destination, and request binding.
5. Resolve the exact capability grant; wildcard grants are prohibited by default.
6. Require human approval for enrollment, route changes, credential export, policy changes, release, and deployment.
7. Emit ALLOW only for the exact approved action, target, and time window. Otherwise emit DENY or HOLD.
8. Append a signed, tamper-evident decision receipt.
9. Never elevate the requesting principal, rewrite its grant, or let it alter the policy evaluator.

### Decision states

- ALLOW: all required proofs and grants are valid.
- DENY: request is outside the grant or violates policy.
- HOLD: evidence is incomplete, stale, or conflicting; human review is needed.
- QUARANTINE: an independently defined containment rule has been met; preserve evidence and restrict only the implicated capability.

Repeated denials may trigger rate limiting and an alert, not automatic attribution of malicious intent or blanket revocation.

## 4. Sole-device profile for the designated phone

The target profile is one explicitly enrolled phone as the sole admitted user device. No device is pre-enrolled by model inference or account nickname.

Enrollment requires an operator-confirmed device identity and public key, preferably generated and retained in hardware-backed Android Keystore. Private keys must not be exportable. A signed challenge proves possession; device attestation is an additional signal, not a substitute for authorization.

The profile must support:
- one active device principal at a time;
- explicit enrollment receipt and human confirmation;
- short-lived session credentials;
- device-bound grants and revocation;
- recovery enrollment with a separately authenticated, human-approved process;
- a clear lost-device recovery and re-enrollment procedure.

A cloned app installation or copied data directory must not inherit the original private key or session authority.

## 5. Gate C replacement architecture

The existing Gate C quarantine remains controlling. This section specifies a replacement to be built independently; it is not permission to resume the frozen bridge.

### Online routing profile

When a replacement gateway is independently reviewed and activated:
- Android Always-on VPN and Block connections without VPN are required for the managed profile.
- The VPN tunnel authenticates the gateway and the device mutually.
- DNS, IPv4, IPv6, and application traffic must be tested for leakage.
- Routes are restricted by policy and destination allowlists where applicable.
- Tunnel loss fails closed for protected traffic; no silent direct-internet fallback.
- Local emergency access, if provided, is a distinct, visible, user-authorized mode and must not be represented as Gate C-protected.
- A gateway outage cannot be solved by silently switching to an untrusted endpoint.

Device-specific setup requires a real gateway endpoint, certificate/trust anchor, enrollment public key, and approved profile. None are created by this document.

## 6. Three Martians supervisory variant

Three Martians 0.1 is an optional supervisor over POG and the Round Field Observatory. It has no ambient authority.

### Watcher
- Read-only inventory and monitoring.
- Captures hashes, source refs, observed state, test results, and signed event receipts.
- Reports discrepancies and confidence; does not edit source or grant permissions.

### Oblator
- Evaluates Watcher evidence against versioned rules.
- May recommend containment; an automated deny is permitted only for pre-approved, narrowly scoped policy rules.
- Preserves the original payload and evidence.
- Never deletes source, mass-revokes credentials, or attributes intent without evidence.

### Dreamweaver
- Builds replacement candidates in isolated branches/workspaces.
- Uses pinned dependencies, declared toolchains, test fixtures, and resource limits.
- Cannot access production signing keys or deploy.
- Produces a change proposal, test evidence, dependency inventory, and rollback plan for human review.

No Martian can modify another Martian's policy, credentials, logs, or trust roots.

## 7. Round Field Observatory

Represent deployment as inspectable layers, not hidden or bypassable trust shortcuts:

1. ABOVE FIELD — governance, identity roots, policy versions, system-wide dependencies.
2. UPFIELD — planned capabilities, research profiles, candidate replacements.
3. OUTFIELD — providers, external APIs, upstream routes, third-party dependencies.
4. ROUNDFIELD — cross-repository contracts, data flows, adapters, provenance edges.
5. INFIELD — source modules, runtime, APIs, local state, capability registry.
6. DOWNFIELD — CI, build artifacts, APKs, deployments, telemetry and recovery.
7. FOUNDATION — canonical records, source ancestry, trust roots, consent and protected evidence.

Each component must have a state: IMPLEMENTED, PARTIAL, PLANNED, BLOCKED, QUARANTINED, FAILED, or UNVERIFIED. A graph edge means a documented relationship, not an authorization to cross it.

## 8. Copy-resistant build and release chain

For every release candidate:
- Pin source commit, submodules, dependencies, compiler/toolchain, build flags, and environment inputs.
- Generate an SBOM and build provenance.
- Produce signed artifact attestations tied to repository, workflow identity, commit, environment, and artifact digest.
- Verify attestations against an explicit trusted builder identity and policy.
- Build independently on a second controlled builder and compare artifact digests; document expected nondeterministic fields if exact equality is not possible.
- Sign release artifacts using a protected signing service or hardware-backed key outside build steps.
- Keep signing, approval, and deployment permissions separate.
- Verify the artifact again at installation and admission time.
- Revoke compromised signing identities through a documented, human-governed recovery process.

Use established standards and tooling where appropriate (SLSA provenance, GitHub artifact attestations, Sigstore/Cosign). Do not invent a proprietary cryptographic primitive.

## 9. Anti-tamper and anti-clone controls

- Hardware-backed, non-exportable device keys where supported.
- Fresh challenge-response; nonce replay prevention.
- Signed manifests bound to artifact digests, issuer scope, version, capabilities, and expiry.
- Transparency or append-only receipts for signing and release events.
- Secure boot / verified boot signals where available.
- Anti-rollback version policy with a recoverable emergency path.
- Duplicate identity detection and explicit re-enrollment.
- Key rotation, revocation, recovery, and compromise drills.
- No secrets in source, logs, manifests, build artifacts, or client-side configuration.

These controls make unauthorized cloning detectable and reduce copied artifacts' authority; they do not prevent copying bits.

## 10. Repository ethics reconciliation

The controlling common rules are:
- Human authority and scoped approval.
- Least privilege and explicit capability boundaries.
- Provenance-preserving corrections.
- Evidence before conclusions.
- Fail-closed consequential operations.
- Reversible changes and recovery.
- Privacy and no covert actuation.

When documents conflict, do not choose whichever is newest by timestamp alone. Record both claims, identify each document's authority and scope, determine explicit supersession, and hold consequential action until resolved. A historical report cannot override a later controlling quarantine. A draft cannot override a ratified policy.

Each repository receives its own adoption record; this shared contract does not silently modify every branch.

## 11. Verification plan

### Unit tests
- absent, expired, malformed, and wrong-scope grants deny;
- copied device data without private key cannot authenticate;
- replayed nonce denies;
- revoked key denies;
- wrong artifact digest or signature denies;
- policy-version mismatch holds or denies;
- unauthorized enrollment and wildcard capability requests deny;
- log tampering is detected;
- Watcher is read-only;
- Oblator preserves originals;
- Dreamweaver cannot access signing/deployment authority.

### Integration tests
- device-to-gateway mutual authentication;
- DNS, IPv4, IPv6, and traffic leak tests;
- tunnel loss blocks protected egress;
- receipt ledger survives restart and detects tampering;
- independent builders produce matching artifacts or a documented diff;
- installed artifact verifies against source and provenance;
- recovery and revocation drills complete without deleting historical evidence.

### Promotion gates
1. Contract and schema review.
2. Unit and integration test evidence.
3. Threat-model and privacy review.
4. Independent build verification.
5. Human approval of exact commit and artifact digest.
6. Staged rollout with rollback.
7. Post-deployment monitoring and signed receipts.

Any missing gate leaves the candidate BLOCKED or UNVERIFIED.

## 12. Explicit non-goals

- No claim that code is impossible to copy.
- No hidden access to private provider systems or model internals.
- No automatic attribution of malicious intent.
- No mass process termination or credential revocation.
- No modification of canonical Ɣơ alphabets, byte fixtures, OG/0, Ɣơ/1, Ɣơ/2, or exchange profiles.
- No Gate C unfreeze, route activation, peer handshake, phone enrollment, APK deployment, or production release.
- No use of a successful test suite as proof of untested behavior.

## 13. Next implementation order

1. Validate this contract against the RRS and signed-adapter work.
2. Add machine-readable POG request, grant, and decision schemas.
3. Implement a pure policy evaluator with deterministic tests and no network side effects.
4. Add append-only decision receipts to the existing ledger contract.
5. Add read-only Round Field inventory output.
6. Add isolated Dreamweaver candidate metadata and test reporting.
7. Prototype device-bound enrollment without enabling routing.
8. Build the replacement Gate C in a separate repository/branch under the quarantine authority.
9. Perform independent security review and device leak tests.
10. Request human approval for any operational activation.

**Release rule:** no implementation may claim to be active until source, tests, signed provenance, device behavior, operator approval, and deployment evidence all identify the same exact release candidate.
