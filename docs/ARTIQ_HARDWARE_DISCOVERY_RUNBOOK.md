# ARTIQ hardware discovery runbook — 192.168.1.75

## Ground-truth interface
M-Labs documents `artiq_coremgmt -D <IP> log` as the command that reads and displays the core log. The core-device management service uses TCP port 1380. The log command is the read-only first contact; do not use `log clear`, `config write/remove/erase`, `reboot`, or `flash` during discovery.

## Android / Termux host route
Native Termux uses Android's Bionic userspace and is not an officially supported ARTIQ installation target. M-Labs documents Linux with Nix, Windows with MSYS2, and OpenBSD ports as supported installation routes. The project provides an experimental Debian PRoot preparation helper, but PRoot compatibility with Nix and ARTIQ is not guaranteed.

From the repository root in Termux:

```sh
bash tools/termux_artiq_host.sh --check
bash tools/termux_artiq_host.sh --install-linux
bash tools/termux_artiq_host.sh --enter
```

Inside Debian PRoot, inspect architecture and kernel first. Do not assume Nix daemon, sandbox, or system integration works under PRoot. If the Nix installer cannot run cleanly, stop and use a supported Linux computer/VM on the same LAN or a remote Linux ARTIQ host. Do not patch around failed Nix isolation or install random wheels.

## Official Linux host route
Choose an ARTIQ release matching the core device's installed gateware. ARTIQ major releases are not interchangeable. Avoid installing the newest beta before identifying the device version. Follow M-Labs' official Nix installation instructions for the selected release.

## Read-only first contact
After the genuine ARTIQ tool is installed and version compatibility is established:

```sh
artiq_coremgmt --version
artiq_coremgmt -D 192.168.1.75 log
```

This reads the core log. An explicit `-D` address avoids requiring a `device_db.py` for this command. Capture the tool version and full output for review; redact unrelated sensitive material.

## Discovery interpretation
A successful log response proves the management endpoint responded; it does not by itself prove board model, hardware revision, gateware version, RTIO channel map, or the identity of `led0`. A timeout/refusal is inconclusive. Record exact model, hardware revision, gateware/firmware version, RTIO channel map, connector/pinout, mass, dimensions, and mounting points only from logs, device database, vendor documentation, or direct measurement.

## RTIO and strap gates
Compare observed device identity with its official manual and local `device_db.py`. Resolve `led0` from the declared device database and RTIO mapping evidence. Do not run output tests as part of discovery. For the strap, measure the actual target device, mounting points, mass, connector, and electrical limits. Do not infer mechanical dimensions from the ARTIQ driver or IP address. Only then prepare a separately reviewed, explicitly approved bench test and dimensioned adapter drawing.
