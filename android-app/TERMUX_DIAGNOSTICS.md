# Termux diagnostics and native APK build boundary

## Observed device environment (2026-12-05)

The supplied Termux diagnostics establish:

- Android/aarch64 userspace.
- Python 3.13.13 (Clang build).
- `$PREFIX=/data/data/com.termux/files/usr`.
- Java executable exists at `$PREFIX/bin/java`.
- Gradle executable exists at `$PREFIX/bin/gradle`.
- `sdkmanager` is not on PATH.
- The earlier filesystem search found only `$PREFIX/share/aapt/android.jar`, which is an AAPT framework stub, not a complete Android SDK platform.
- The earlier `pip install qnexus pytket` attempt failed: qnexus releases shown require Python >=3.10 and <3.13; pip also found no compatible pytket distribution for this Termux/aarch64 environment.

## What this means

### Nexus bridge

Do not retry `pip install qnexus pytket` under Python 3.13.13 in this Termux environment. The reported qnexus Python range excludes 3.13, and the pytket wheel/build resolution failed for this platform. The Nexus bridge is an optional provider process and does not need to run inside the Android APK.

Use a supported desktop/server Python 3.11 or 3.12 environment for the bridge, following `quantinuum-bridge/README.md`. The browser statevector simulator does not need qnexus, pytket, or a Nexus login.

### Native APK

The Android app uses AGP 8.7.3, Gradle 8.9, Java 17, compileSdk 35, minSdk 26, and targetSdk 35. The Termux screenshot confirms Java and Gradle commands exist, but does not show their versions or a complete Android SDK installation. Since `sdkmanager` is absent and the SDK root paths previously tested did not exist, local APK compilation is not yet established.

The native build script intentionally requires `ANDROID_HOME` or `ANDROID_SDK_ROOT` to point to a real SDK containing platform 35 and matching build-tools. Do not point those variables at `$PREFIX/share/aapt`.

Check the installed tool versions with:

    java -version
    gradle --version
    printf 'ANDROID_HOME=%s\nANDROID_SDK_ROOT=%s\n' "${ANDROID_HOME:-}" "${ANDROID_SDK_ROOT:-}"
    test -f "$PREFIX/share/aapt/android.jar" && echo "AAPT stub present (not a full SDK)"

If the full Android SDK is not installed and maintained on this device, use the repository's GitHub Actions build. The verified CI build uses Temurin Java 17 and Gradle 8.9 and compiles the independent APK.

## Verified APK CI

At commit `876e8221786e91aad91309a6dcdbf320f14b39ce`, GitHub Actions APK run #156 completed successfully:

- Asset and 38-identity registry checks passed.
- `:app:assembleDebug` passed.
- APK checksum verification passed.
- Debug artifact was uploaded.

The artifact is a debug/test APK, not a Play Store production-signed release. Install and exercise it on a physical Android device before preparing a signed production release.

## Runtime boundaries

- The Android APK remains a native Android application; its floating system overlay, permission flow, and document picker are not replaced by hosted web behavior.
- Browser simulation remains separate from Nexus provider execution.
- No Nexus hardware job was submitted by this build.
