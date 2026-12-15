# MOSAIC × OLPIRT Integration Contract

Branch: feature/mosaic-olpirt-foundation-20261215. Status: staged design contract.

## Existing boundaries to preserve
- CANIS external providers remain opt-in and disabled by default.
- Provider secrets remain in the host application's secure secret store.
- Companion memory and provider consent remain explicit.
- Existing CANIS APIs and platform bridges are not silently replaced.
- PONS and SQEIB are not redefined by this adapter contract.

## Event bridge
The integration emits MOSAIC Motion DNA events for supported state transitions:
- repository and artifact changes;
- CANIS provider-consent changes;
- gateway configuration and credential rotation;
- build, package, and deployment events;
- device permission changes where the host platform exposes them.

Every event includes resource identity, source, timestamp, observer identity, evidence references, and a digest. A digest is an integrity fingerprint, not proof of truth or ownership.

## Separation of duties
The Observer adapter is read-only. The Operator adapter proposes actions. A separate approval authority validates exact scope and expiry. No adapter may approve its own proposed action.

## PONS trigger
PONS Sentinel remains dormant unless an independently verified unauthorized change affects an explicitly registered IP asset with a known baseline. Ordinary errors, unknown files, provider failures, and network anomalies do not wake PONS.

## Safe response
The adapter may recommend pausing a specific owned integration or revoking a compromised credential. It must not shut down unrelated systems or any third-party network. Destructive remediation, production deployment, and broad network changes require separate authorization and a tested rollback.

## Coverage limitation
The CANIS repository integration cannot observe every Android OS, browser, router, ISP, or network event. Those require separately installed, permissioned agents and explicit enrollment. No global coverage claim is made.
