# Backstitch Quarantine and Ethical Evidence Standard v0.1

Status: experimental specification; isolated branch; not deployed.

## Purpose

Backstitch turns failed, suspicious, contradictory, or regressive behavior into preserved evidence and safe regression-learning candidates. A prior failure becomes a "backstitch": it informs future checks without being repeated against production systems.

## Ethical invariants

1. Honesty: distinguish observation, inference, hypothesis, and unknown. A signal is not proof of intent.
2. Care: protect people, private information, devices, and original work. No retaliation, doxxing, or punitive automation.
3. Clarity: explain why an event was flagged, its confidence, scope, and uncertainty.
4. Consent and authority: monitor only explicitly authorized assets and data sources.
5. Preservation: retain original evidence with custody metadata; never silently rewrite source evidence.
6. Least privilege: the observer is read-only; the quarantine controller can only hold/deny within a declared scope; candidate builders cannot release or deploy.
7. Reversibility: quarantine has owner, reason, timestamp, review date, and recovery path.
8. No payload execution: suspicious inputs are never executed, replayed, propagated, or used to probe third-party systems.

## Evidence capture contract

A collector operating on an authorized asset may create an evidence object containing:
- event ID, UTC observation time, sensor/source identity, component identity;
- original artifact digest, byte length, media/content type, acquisition method;
- opaque evidence-vault reference, access classification, retention deadline;
- collector identity, policy version, custody receipt and subsequent access history.

Raw artifacts belong in a separately encrypted, access-controlled evidence vault. Do not put raw exploit payloads, credentials, session tokens, personal data, or private keys in ordinary logs, issue descriptions, telemetry, or this classifier. If such data is present, preserve the sealed original only when lawful and necessary; restrict access and create a sanitized analytical copy. Do not destroy canonical evidence.

## Backstitch signal vocabulary

- signature_invalid
- integrity_mismatch
- replay_detected
- policy_contradiction
- privilege_boundary_crossing
- unexpected_destination
- parser_anomaly
- consent_mismatch

Unrecognized signals go to human review. The classifier emits a disposition, not an attribution or command.

## Quarantine lifecycle

OBSERVED -> EVIDENCE_SEALED -> TRIAGED -> HOLD / QUARANTINE_CANDIDATE -> REVIEWED -> REGRESSION_TEST_CANDIDATE -> VERIFIED_FIX -> HUMAN_RELEASE_APPROVAL.

A classification is not itself a production quarantine action. A separate authorized controller must enforce a narrowly scoped hold and append a signed receipt. Release requires independent verification and human approval. No auto-unquarantine, auto-ban, mass revocation, deletion, or external propagation.

## Spidey-sense / contradiction watch

Compare observed behavior against versioned policy and expected contracts:
- declared versus observed identity, destination, privilege, and data flow;
- integrity and signature results;
- nonce/replay state;
- consent and grant scope;
- unexpected changes to protected configuration;
- regression against previously verified behavior.

Emit: observed facts, relevant policy/version, expected behavior, actual behavior, confidence, affected scope, evidence digest/reference, recommended safe next step. Do not infer motive or treat compliance with a malicious-looking pattern as proof of maliciousness.

## Learning from the seed pit

The isolated learning environment accepts sealed evidence references and sanitized fixtures only. It may derive static indicators, parser tests, policy-contradiction tests, and regression cases. It must not execute hostile artifacts, connect to external targets, train on secrets, or export raw payloads. Every derived test links back to the source evidence digest and policy version.

## Component separation

- Watcher: read-only sensing and event packaging.
- Oblator: scoped hold/deny proposal and evidence custody; no deletion or attribution.
- Dreamweaver: isolated test and replacement candidates; no production credentials or release authority.
- POG: independently verifies principal, device, grant, consent, policy version and approval.
- RRS: inventories declared/observed components and dependencies; findings are evidence, not permission to mutate.

## Acceptance gates

- schema validation and deterministic unit tests;
- payload never reaches evaluator or ordinary logs;
- unknown signals fail to human review;
- original digest and custody metadata survive derived-test creation;
- no network, filesystem, privilege, deployment, or release side effects in classifier;
- explicit authorization for each monitored asset;
- independent security review before any collector or quarantine controller is connected.

## Current implementation boundary

The companion module is a pure classifier that accepts metadata, a SHA-256 digest and an opaque evidence reference. It does not collect traffic, store payloads, write receipts, quarantine devices, change firewall rules, monitor external networks, or deploy itself.
