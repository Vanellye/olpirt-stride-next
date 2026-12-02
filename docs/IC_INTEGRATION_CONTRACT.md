# IC integration contract — CANIS Android CI

## Purpose

This contract makes the Android CI gate explicit and diagnosable. It separates environment provisioning failures from compiler, CMake, JNI, and test failures.

## Integration Core (IC) gate sequence

The Android job must pass these gates in order:

1. **Source identity** — check out the exact GitHub Actions event revision; record `GITHUB_SHA` in the job summary.
2. **SDK bootstrap** — install Android command-line tools and `platform-tools` only. Do not request the retired SDK package named `tools`.
3. **Pinned NDK** — install NDK `27.2.12479018`; do not silently float to another NDK version.
4. **Toolchain preflight** — verify the NDK CMake toolchain and Linux x86_64 Clang executable exist, and verify `source.properties` reports the pinned revision.
5. **Target contract** — configure CMake for `arm64-v8a`, Android API 21, and `STRIDE_BUILD_ANDROID_ADAPTER=ON`.
6. **Build evidence** — compile the Android JNI libraries. A successful SDK setup alone is not a successful Android build.

A failure must remain attributed to the gate that failed. In particular, an SDK package-resolution failure must not be reported as a JNI or C++ compilation failure.

## Root cause fixed

The previous workflow called `android-actions/setup-android@v3` without overriding its package list. Its default list included `tools`; the SDK manager no longer provides that package, so setup failed before NDK installation or CMake configuration began.

The workflow now explicitly sets `packages: platform-tools`, then installs the pinned NDK separately with `sdkmanager --install "ndk;27.2.12479018"`. The preflight records the source SHA, runner, ABI, API level, and NDK revision in the GitHub Actions step summary.

## IC-1 Integration Contract — release provenance (separate gate)

The IC-1 cryptographic release contract is distinct from this Android environment preflight. It binds:
- the verified source revision;
- the GitHub Actions OIDC workload identity;
- a Fulcio-issued signing certificate;
- the Sigstore bundle and signature;
- the Rekor transparency-log entry and inclusion proof.

This Android CI repair does **not** claim that IC-1 release signing is implemented or satisfied. It records build inputs and verifies the toolchain only. IC-1 must be completed and independently verified before treating a release artifact as provenance-attested.

## Acceptance criteria

- [ ] Android SDK setup no longer requests `tools`.
- [ ] Pinned NDK installs and its revision is checked.
- [ ] CMake configuration completes for the declared ABI/API target.
- [ ] Android JNI libraries compile successfully.
- [ ] Host CMake/CTest and iOS simulator jobs remain independently visible.
- [ ] IC-1 signing/transparency evidence is not inferred from a passing compile.

## Safety and repository boundary

This workflow builds native libraries only. It does not deploy, publish, sign, or submit billable work. Changes are isolated on `fix/canis-android-sdk-ic-contract`; `main` is not modified.
