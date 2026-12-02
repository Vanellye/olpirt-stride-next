# Quantinuum adapter boundary

This directory defines the integration boundary; it is not a live provider client.

## Current state

- Provider: unconfigured
- Job submission: disabled
- Credentials: none stored in this repository
- QPU execution: requires a separately implemented server-side adapter and explicit approval
- Browser console: creates a portable job manifest only

## Required adapter contract

A future server-side adapter must implement these stages:

1. **Identity and account check** — authenticate using the provider's supported secure flow; verify account, project, quota, and permitted backend.
2. **Manifest validation** — validate schema, backend, resource limits, input provenance, and allowed computational scope.
3. **Approval gate** — require an explicit, attributable approval for any billable QPU submission. A generated manifest is not approval.
4. **Submission** — use the official, current Quantinuum Nexus / InQuanto interfaces documented for the connected account. Do not guess endpoints or protocol fields.
5. **Audit trail** — record request digest, approver, provider job identifier, timestamps, backend, status, and returned artifact digests. Never record secrets.
6. **Result classification** — label outputs as computational results. Do not represent them as spectroscopy, assay measurements, molecular coupling, or biological validation.

## Security requirements

- Credentials belong in a server-side secret manager or protected runtime environment, never in browser storage, source files, logs, or chat.
- The adapter must fail closed when identity, quota, approval, schema validation, or provider status is unavailable.
- Default mode is dry-run. No network submission occurs from the static console.
- Never expose a provider credential to the browser.
- Keep provider-specific code isolated from the evidence register and user interface.

## Research boundaries

The adapter is for authorized computational chemistry / quantum-computing workloads only. It must not control biological exposure, DNA modification, or interventions. Computation alone is not biological evidence. Preserve units, calibration, controls, uncertainty, negative results, and provenance for any separately collected experimental records.

## Activation checklist

- [ ] Confirm the provider's current official API / SDK documentation and supported authentication method.
- [ ] Implement and review a server-side adapter against that documentation.
- [ ] Add mocked contract tests and provider sandbox tests.
- [ ] Verify account permissions and quotas.
- [ ] Add an explicit approval record and audit logging.
- [ ] Obtain user approval before any billable QPU job.
