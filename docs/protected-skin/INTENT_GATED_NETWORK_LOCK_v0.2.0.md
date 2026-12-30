# Protected Skin — Intent-Gated Network Lock v0.2.0

## Security behavior

Protected Skin includes an explicitly user-started Android `VpnService` that creates a local TUN interface and discards all IPv4 and IPv6 packets routed to it. It has no remote VPN endpoint, proxy, forwarding path, packet archive, packet inspection, or decryption logic.

The user must approve Android's VPN permission prompt before the service starts. The app does not silently enable the VPN. The user can stop it from the app; Android can also revoke VPN authorization.

## Expected impact

While active, this is a **full IP traffic block**, not selective per-intent routing. Internet access, notifications, messaging, app synchronization, and Wi-Fi calling can stop. Cellular voice behavior varies by carrier and device. The lock should only be enabled when the user intentionally wants network isolation.

This implementation does not provide a way to permit a single destination while the lock remains active. A future allowlist/intent broker must be separately designed and independently tested before claiming selective access.

## Android settings

After installing and granting the VPN prompt, the user may open Android Settings → Connections → More connection settings → VPN → Protected Skin, then enable Always-on VPN and (if desired) Block connections without VPN. Labels vary by Android / One UI release. These system settings are user-controlled and are not changed silently by the app.

Always-on VPN with lockdown means Android can restart the service and keep traffic blocked after reboot. The user should know how to disable the VPN in Settings if the app is unavailable.

## Privacy and limits

The local sink does not contact a VPN provider and does not forward traffic. This reduces exposure by preventing ordinary IP traffic from leaving while the lock is active. It does not make the device invisible: cellular registration, Wi-Fi association, radio signaling, and carrier metadata are outside this app's control. Encryption is not a substitute for radio silence.

The app UI and source documentation deliberately state what the feature does. Hiding security behavior from the owner or auditors would undermine trust; privacy comes from minimizing data flow and access, not concealing implementation from authorized review.

## Verification gates

- Build and install on a supported Android device.
- Verify Android VPN consent is required on first activation.
- Verify IPv4 and IPv6 connectivity fail while active.
- Verify connectivity returns after disabling the service.
- Verify VPN revocation and process/service restart behavior.
- Verify Always-on VPN / lockdown behavior on Samsung One UI before recommending it as production-ready.
- Verify no packet payloads, DNS requests, destinations, or user activity are logged or stored.

This is a prototype traffic sink, not a commercial VPN and not yet independently validated on the Galaxy Z Fold 7.
