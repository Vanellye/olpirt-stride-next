# Termux Quantum / ARTIQ bridge

## Findings from the Termux screenshot
- `ANDROID_SDK_ROOT` was set to a nonexistent path. The Termux prefix is not a complete Android SDK.
- The installed `aapt` / `aapt2` packages are asset packaging tools, not the full SDK manager, platform, build-tools, Gradle, and signing toolchain.
- `pyktet` is misspelled; the package is `pytket`.
- The `qnexus` releases shown by pip require Python `>=3.10,<3.13`. Use Debian's Python in a PRoot environment rather than forcing those wheels into the Termux Python.

## Bootstrap
Run inside Termux:
```sh
bash tools/setup_termux_quantinuum.sh
```
This installs Node.js and proot-distro in Termux, then a Debian virtual environment with qnexus and pytket. ARM64 wheel availability can vary; if pip reports no matching wheel, stop and use a supported Linux host instead of disabling version checks.

## Local relay
Start:
```sh
node tools/termux_quantinuum_bridge.mjs
```
Check:
```sh
curl http://127.0.0.1:8787/health
```
The relay defaults to safe relay-only mode. It returns 503 for job submission until `G38_UPSTREAM_URL` points to a broker you control. The optional bearer token is read from `G38_UPSTREAM_TOKEN`; never hard-code secrets in the APK or repository. Hardware targets require an explicit `hardware_approved: true` field. Emulator targets do not require hardware approval.

This relay does not emulate Quantinuum hardware, authenticate a provider, or claim a job ran. It only validates requests and forwards them to the configured upstream broker. Keep it bound to the local device; do not expose it publicly.

## Android APK build boundary
AAPT is not an SDK installation. The uploaded APK is a compiled artifact, not a Gradle source project. Rebuilding and re-signing it requires the matching Android project and a complete supported SDK/build-tools environment. No APK binary is changed by these Termux scripts.
