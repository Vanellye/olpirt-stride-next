# OG UV–RF Interoperability Bridge

Status: experimental software adapter contract; no physical UV transmitter, RF radio, cellular band, or upstream endpoint is implemented here.

## Purpose

`og-uv-rf-bridge.mjs` converts calibrated UV sensor observations into typed, provenance-preserving telemetry envelopes. A separately supplied transport adapter may carry those data over an authorized IP or RF telemetry interface.

This is **data interoperability**, not conversion of UV photons into RF radiation. The bridge does not tune radios, select frequencies, create cellular bands, control Android radios, install routes, or bypass carrier/spectrum authorization.

## Measurement contract

`createUvSignalEnvelope(observation, options)` requires:
- wavelength in the UV range (100–400 nm), in nanometres;
- irradiance and uncertainty in W/m²;
- `calibrated: true` and a non-empty calibration ID;
- source ID and timestamp.

The envelope retains the original observation, records the wavelength band, and hashes the exact serialized source observation with SHA-256. The digest is an integrity reference, not proof that a sensor reading is truthful or independently calibrated.

## Transport contract

`createSignalTransportBridge(adapter)` accepts an operator-provided adapter only when it has an ID, `send()`, explicit `authorized: true` and the `telemetry:send` capability. It sends a bounded application-level JSON frame and requires an acceptance receipt containing the matching payload digest.

The bridge does not treat a successful adapter receipt as proof of internet reachability, RF transmission, carrier provisioning, peer identity, or TLS authentication. Those are separate transport and deployment gates.

## Ablation boundary

The UV measurement contract, transport adapter, peer identity and physical bearer remain independent modules. A failed transport can be replaced without rewriting sensor provenance or weakening identity, consent, authorization, release review, or rollback requirements.

## Tests

`node --test tools/test_og_uv_rf_bridge.mjs`

The tests use fixtures only. They do not activate hardware or contact a network.
