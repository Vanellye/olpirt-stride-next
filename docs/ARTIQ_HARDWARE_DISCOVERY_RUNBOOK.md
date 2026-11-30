# ARTIQ hardware discovery runbook — 192.168.1.75

## Verified interface facts
The current ARTIQ documentation identifies TCP 1380 as the core-device management port. The supported command `artiq_coremgmt -D <IP> log` retrieves and displays the core log. The log command without a mutating subcommand is the selected read-only first contact. Do not use `log clear`, `config write/remove/erase`, `reboot`, or `flash` during discovery.

## Local execution
Run from a trusted machine on the same reachable network with the matching ARTIQ installation:

```sh
python3 tools/artiq_readonly_probe.py
python3 tools/artiq_readonly_probe.py --read-log
```

The first command is plan-only and makes no network connection. The second explicitly requests the core log from 192.168.1.75. It does not reset, configure, flash, clear logs, or activate outputs. Capture the complete output and ARTIQ version for review; redact network credentials or unrelated sensitive material before sharing.

## Discovery interpretation
- A successful log response proves that the management endpoint responded; it does not by itself prove the exact board model, installed gateware, RTIO channel map, or the identity of `led0`.
- A timeout/refusal is inconclusive: check that the host is on the correct LAN/VLAN, the address is current, the board is powered, and management traffic is permitted.
- Record exact model, hardware revision, gateware/firmware version, RTIO channel map, connector/pinout, mass, dimensions, and mounting points only from device logs, device database, vendor documentation, or direct measurement.
- Never infer the physical strap adapter or output mapping from the software driver name or IP address.

## Next hardware gate
After the log is reviewed, compare the observed device identity with its official manual and the local `device_db.py`. Resolve `led0` through explicit device-database and RTIO mapping evidence. No output test is part of discovery. Only then prepare a separately reviewed, explicitly approved bench test.
