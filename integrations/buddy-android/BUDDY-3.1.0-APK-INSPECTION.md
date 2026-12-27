# Buddy 3.1.0 APK inspection — CANIS integration gate

Date: 2026-12-27

## Scope and method

Two user-supplied APKs were inspected as ZIP/APK containers. This is static artifact inspection only. No APK was installed, executed, modified, resigned, or connected to a device. The binary Android manifests were not decoded into package/component declarations in this pass, and DEX was not decompiled. Findings below are limited to container inventory and readable embedded assets.

## Supplied artifacts

| Artifact | Size | SHA-256 | Inventory |
|---|---:|---|---|
| `buddy-mcp-v3.1.0.apk` | 8,286,363 bytes | `73168cd5c1ae2c501e510b954d28ead1427c93ca297532ed158f4a33715d229c` | 131 ZIP entries; `classes.dex`; no `lib/*` native libraries; no embedded `assets/linux/buddy-run` |
| `buddy-v3.1.0.apk` | 12,330,368 bytes | `c8e37cbe86f5201735630331dd7e45e9fa5dd4f5b156ca9ce2a959d87e5c0cd1` | 908 ZIP entries; `classes.dex`; ARM64 native libraries including `libbuddyengine.so`, `libbuddypty.so`, `libproot.so`; embedded Linux runner and build skills |

The two APKs have different DEX and manifest bytes. The larger APK contains the full embedded Linux assets; the smaller artifact does not contain the Linux runner asset. Both DEX files contain class/string references associated with Buddy's `ChatHub`, and Android Keystore API references. Those string references alone do not establish call semantics or prove a working CANIS integration.

## Verified embedded Android build workflow in the full Buddy APK

The larger APK embeds `assets/linux/android-app/SKILL.md`, `build-apk.sh`, `setup-toolchain.sh`, and `assets/linux-edition/android-app-install.md`. The documented Buddy build path is:

- Build inside Buddy's built-in Alpine Linux environment.
- Use plain Java and Android framework APIs; the documented flow does not use Gradle or Android Studio.
- Use OpenJDK 17, `aapt2`, `d8`, `apksigner`, and Android platform 36.
- New generated apps use `minSdk=26` by default.
- Output path is `PROJECT/build/app.apk`.
- The install guide requires the user to confirm Android's installer prompt; an agent must not tap through or claim user confirmation.

This gives a viable on-device build route for a separate CANIS companion/bridge APK, but it is not proof that the existing Buddy app can be safely modified by injecting a DEX or replacing native libraries.

## Runtime integration implications

The CANIS adapter currently in this PR is a patch artifact. These APKs do not provide editable Buddy Java source. The full APK's embedded `assets/linux/buddy-run` is a substantial shell launcher/agent event-stream bridge, not the Java source for Buddy's in-app `Team`, `ChatHub`, or `Helper` classes. Its `ask` command starts an agent run and streams events to the app; it is not a substitute for the app-level team coordinator.

Therefore, the safe integration order is:

1. Obtain the exact Buddy 3.1.0 source tree or a writable fork matching these APKs.
2. Confirm the actual source definitions and lifecycle for `Team.tell`, `ChatHub.sendMember`, `Helper.runFor`, and `Team.reported` against that source revision.
3. Add a narrow host adapter and JNI bridge behind explicit feature flags; do not patch compiled DEX or ship a repackaged Buddy APK.
4. Keep the agent runner as the execution authority. CANIS may propose, route, verify, and synthesize work, but must not bypass Buddy's permission prompts, user approvals, stop controls, or per-agent isolation.
5. Implement the production Android Keystore AEAD provider and durable consent adapter before enabling persistent shared memory.
6. Build and test in Buddy's own on-device toolchain, then verify installation and runtime behavior with user-confirmed installer actions.

## Security and acceptance gates

- No plaintext memory fallback.
- Per-scope key separation; authenticated encryption (AES-GCM or ChaCha20-Poly1305) with unique nonces.
- Consent is explicit, persisted, scope-bound, revocable, and checked on every read/write/export.
- Deletion invalidates the scoped key and removes or cryptographically erases corresponding journal records; verify behavior after process restart.
- Test tamper detection, replay/duplicate handling, concurrent writes, process death, offline operation, and recovery.
- Test Buddy single-agent, team dispatch, member completion, stop/resume, incognito/no-persist, and approval-denied paths.
- Keep external provider access disabled unless separately enabled by the user.

## Current status

- APK container inventory and embedded build workflow: inspected.
- Buddy 3.1.0 source-level integration: blocked pending the matching source tree or writable fork.
- Production Android Keystore/consent adapters: not implemented.
- APK build/install: not attempted.
- Existing CANIS draft PR remains isolated and unmerged.
