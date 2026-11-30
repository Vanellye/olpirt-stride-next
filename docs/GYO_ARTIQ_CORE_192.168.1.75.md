# Ɣơ / ARTIQ Core Integration — 192.168.1.75

Status: integration contract and discovery plan; no device session has been opened.
Target host: 192.168.1.75
ARTIQ device key: core

## Known project configuration
- Driver: artiq.coredevice.core.Core
- ref_period: 1e-9 seconds
- core_log controller: IPv6 loopback (::1), TCP 1380, targets core
- Existing experiment shape: LED(EnvExperiment), dependencies core and led0; kernel calls core.reset() then led0.on().
- Physical hardware model and led0 channel/mapping are not yet identified.

## Ɣơ integration boundary
Ɣơ exposes a typed ARTIQ device profile through a narrow adapter. The language runtime must not embed credentials, assume hardware identity, or infer channel mapping.

Profile fields: host, device_id=core, driver, ref_period_seconds, controller, controller_bind, controller_port, and declared resources. led0 remains unresolved pending verified mapping.

## Capability policy
Allowed after discovery and operator authorization: scoped configuration reads, identity/capability inventory, mapping inspection, staging an execution request for human approval, and operation of an explicitly verified output under separately approved action.

Denied: erase, firmware flashing, reboot, unreviewed configuration writes, guessed device identity, guessed LED channel, and automatic execution on discovery.

The historical core.reset() then led0.on() sequence is source context only, not an execution instruction. No activation is authorized by this contract.

## Ɣơ API proposal
- artiq.discover(endpoint) -> DeviceInventory
- artiq.read_config(device, key) -> ConfigValue
- artiq.inspect_mapping(device, resource) -> MappingEvidence
- artiq.stage(device, operation) -> ApprovalRequest
- artiq.execute(approval) -> ExecutionReceipt

All operations require explicit scopes, device identity, provenance, operator authorization, and an append-only audit record. Discovery is read-only. Execution rejects expired, mismatched, or insufficiently scoped approvals.

## Waist-strap replacement direction
Treat the strap as a modular, non-invasive accessory for this project and future compatible equipment. Mechanical attachment is a replaceable adapter, not an assumed ARTIQ mounting point. Electronics are isolated from ARTIQ control outputs. Optional sensors are read-only by default. Power and signal connectors are keyed and reverse-protected. No actuator, stimulation, or safety-critical control is included. Physical fit, material, load rating, and connector geometry require measurements of the actual target before fabrication.

## DIG validation
1. Validate endpoint syntax and profile schema without connecting.
2. Unit-test denials for erase, firmware flash, reboot, and unreviewed writes.
3. Mock inventory responses; unknown identity and unknown led0 mapping remain unresolved.
4. Verify discovery remains read-only until separately authorized.
5. Bind approval to exact device identity, operation, scope, expiry, and provenance.
6. Test waist-strap accessory profile parsing independently from ARTIQ hardware.
7. Only after review, perform an explicitly approved read-only discovery session.

## Drive Slow release criteria
No device access, writes, reset, LED activation, or fabrication is performed by this document. A successful DIG mock test is not physical hardware verification. Preserve CANIS companions, Ɣơ compiler bootstrap, and main.
