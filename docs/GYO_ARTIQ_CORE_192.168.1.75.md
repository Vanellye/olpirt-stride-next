# Ɣơ / ARTIQ Core Integration — 192.168.1.75

Status: integration contract and discovery plan; no device session has been opened.

## Target profile
- Host: 192.168.1.75
- ARTIQ device key: core
- Driver: artiq.coredevice.core.Core
- Reference period recorded in project notes: 1 ns
- Core-device management utility: artiq_coremgmt
- Management transport: TCP port 1380
- First operation: log retrieval only
- `led0` physical/RTIO mapping: unresolved

## Ɣơ integration boundary
Ɣơ exposes a typed ARTIQ device profile through a narrow adapter. The language runtime must not embed credentials, assume hardware identity, or infer channel mapping. The first bridge version invokes the genuine ARTIQ CLI on a compatible Linux host; it does not reimplement the ARTIQ wire protocol.

## Capability policy
Discovery is read-only. Configuration writes and execution require separately scoped operator approval. Erase, firmware flashing, reboot, unreviewed configuration writes, guessed device identity, guessed channel mapping, and automatic activation are denied.

The historical core.reset() then led0.on() sequence is source context only, not an execution instruction. No activation is authorized by this contract.

## Proposed Ɣơ API
- `artiq.discover(endpoint) -> DeviceInventory`
- `artiq.read_log(device) -> CoreLogEvidence`
- `artiq.inspect_mapping(device, resource) -> MappingEvidence`
- `artiq.stage(device, operation) -> ApprovalRequest`
- `artiq.execute(approval) -> ExecutionReceipt`

Every result carries source host, tool version, timestamp, command, exit status, and evidence digest. The v1 bridge exposes only discover/read-log. Other operations remain unavailable until their policy and approval paths are independently implemented and tested.

## Waist-strap direction
Use a modular, non-invasive accessory with replaceable mechanical adapters, removable electronics, isolated read-only sensing, keyed low-voltage connectors, strain relief, and no actuator or stimulation. Do not modify the ARTIQ device. Physical fit, material, load rating, enclosure dimensions, and connector geometry require measurements and vendor evidence before fabrication.

## Drive Slow gates
No device access, writes, reset, LED activation, or fabrication is performed by this contract. A mock test is not physical hardware verification. Preserve existing CANIS companions, Ɣơ bootstrap, branch history, and `main`.
