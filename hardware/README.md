# CANIS hardware target registry

The shared C++ registry is compiled into `canis_core`, so Android JNI, iOS
Objective-C++, desktop, and embedded hosts use the same target identifiers.

## Registered targets

- Existing controllers/edge hosts: Samsung Galaxy Z Fold7 (Android/Termux/JNI)
  and Apple iPhone 17 Pro (iOS/Swift/Objective-C++).
- Existing peripherals: Monster Bluetooth speaker (audio output) and a
  Schumann resonance generator (ELF signal instrument; model/interface must be
  configured and safety-checked before use).
- Generic Android/iOS devices plus Linux and macOS workstations.
- Primary physical quantum-control target: AMD ZCU216 running QICK/tProc v2.
  QICK is a quantum-instrumentation controller, not itself a quantum processor.
- Additional QICK-compatible board families: ZCU111 and RFSoC4x2.
- Remote QPU extension targets: IBM Quantum, IonQ, Rigetti, and D-Wave.
- General-purpose targets: USB/serial instruments, custom FPGA, SDR/RF,
  sensor peripherals, custom network hardware, and a local reference simulator.

## Execution safety

Registration is not proof of connection or permission to actuate hardware.
All physical targets are disabled until the host supplies a runtime gate.
QICK additionally requires a configured board endpoint, verified bitstream/
firmware, calibration, hardware interlocks, and explicit operator approval.
The C++ gate is a policy check; the host adapter must independently enforce
the same conditions immediately before any physical operation.

Phone targets provide controller, edge-compute, and permission-scoped sensor
capabilities. They are not quantum processors. Unknown devices are not
silently mapped to a known target; add an explicit adapter and registry entry.

## QICK board discovery (read-only)

`hardware/qick/probe_board.py` uses the official `qick.QickSoc` API on the
RFSoC/PYNQ host. It initializes the board from the selected firmware bitfile
and emits a JSON board summary. It does not load a program, trigger tProc,
configure DACs, emit RF, or acquire experiment data.

Install the QICK software and board-specific firmware on the supported RFSoC
image, then run:

```sh
python3 hardware/qick/probe_board.py --bitfile /path/to/qick_216.bit
```

The bitstream path, firmware build, RF chain, channel map, clocking, and
calibration are board-specific. Do not enable experiment execution until the
system owner has validated the physical RF path, safe output levels, loads,
interlocks, and experiment-specific pulse/readout configuration.

QICK API reference: https://docs.qick.dev/latest/modules.html
QICK getting started: https://docs.qick.dev/latest/tutorials/00_Getting_Started.html
