# LAB DOORWAY — hardware and network boundary

## Purpose

LAB DOORWAY is a dedicated, hardened router between a phone-provided cellular uplink and a private lab LAN. The physical SIM remains in the Android phone. The initial phone uplinks are USB tethering (preferred) and Wi-Fi hotspot (fallback).

This document specifies an architecture only. It does not claim hardware has been purchased, connected, configured, or verified.

## Topology

```text
Android phone (physical SIM)
  ├── USB tethering ──┐
  └── Wi-Fi hotspot ─┴──> LAB DOORWAY WAN
                              |
                       firewall + VPN
                              |
                       private Ethernet LAN
                              |
                         ARTIQ host
                              |
                      ARTIQ core device
```

## Hardware acceptance requirements

- Router platform with supported USB host/tethering capability.
- Wi-Fi WAN/client mode for hotspot fallback.
- At least one Ethernet LAN port; gigabit preferred.
- OpenWrt-supported firmware or a maintained Linux router distribution.
- Sufficient RAM/storage for WireGuard, firewall, logs, and updates.
- Local recovery/admin path that does not depend on cellular service.
- Power supply and thermal behavior suitable for continuous operation.

Do not buy based only on marketing claims. Verify the exact hardware revision, firmware support, USB tethering compatibility with the actual phone, and Wi-Fi WAN behavior before purchase.

## Network policy

- USB tethering is preferred WAN; Wi-Fi hotspot is fallback.
- Failover is preferred over link bonding. Do not assume simultaneous aggregation.
- Keep the lab LAN on a dedicated private subnet that does not overlap the phone's tethering subnet.
- Use WireGuard or an equivalently authenticated VPN for remote access.
- Deny unsolicited inbound WAN traffic.
- Do not expose ARTIQ management ports directly to the internet.
- Restrict VPN peers to explicitly approved lab destinations and ports.
- Keep gateway management on the trusted LAN or a separate management VLAN.
- Store private keys in protected device storage, never in Git.

## ARTIQ safety boundary

Initial access is read-only discovery and log retrieval only, after verifying the actual host identity and device database. No reset, firmware upload, experiment submission, device write, or privileged execution is authorized by network connectivity alone. Each such operation requires a separate, explicit approval and a verified target.

The previously mentioned ARTIQ address is not a validated target: the phone's observed cellular route did not contain a route to that private subnet. Do not hard-code it as a live endpoint.

## Bring-up gates

1. Identify exact router model and hardware revision.
2. Verify USB tethering support with the phone.
3. Verify Wi-Fi WAN fallback.
4. Configure non-overlapping WAN/LAN addressing.
5. Configure firewall and VPN.
6. Test failover and recovery.
7. Verify lab host reachability through the tunnel.
8. Verify ARTIQ host identity and device database.
9. Run a read-only probe and preserve output.
10. Review any write-capable operation separately.

## Evidence to retain

Record firmware version, router model/revision, interface names, sanitized subnet plan, VPN peer identity fingerprints, failover test results, ARTIQ host identity, device database provenance, and read-only probe output. Never store passwords, private keys, SIM PINs, or access tokens in the repository.
