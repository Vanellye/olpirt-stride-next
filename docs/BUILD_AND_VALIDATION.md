# Build and validation

## Host build
Requirements: CMake 3.16+ and a C++11 compiler.
```sh
cmake -S . -B build -DSTRIDE_BUILD_TESTS=ON -DCANIS_BUILD_TESTS=ON
cmake --build build --parallel
ctest --test-dir build --output-on-failure
```

## Android NDK build
Use Android NDK 27.2.12479018 and Ninja. The CI workflow installs `platform-tools` only through `android-actions/setup-android`, then installs the pinned NDK separately. Do not request the retired SDK package `tools`.
```sh
sdkmanager --install "ndk;27.2.12479018"
export ANDROID_NDK_HOME="$ANDROID_SDK_ROOT/ndk/27.2.12479018"
cmake -S . -B build-android -G Ninja \
  -DCMAKE_TOOLCHAIN_FILE="$ANDROID_NDK_HOME/build/cmake/android.toolchain.cmake" \
  -DANDROID_ABI=arm64-v8a -DANDROID_PLATFORM=android-21 \
  -DSTRIDE_BUILD_ANDROID_ADAPTER=ON
cmake --build build-android --parallel
```
Portable core remains C++11. The Android adapter build is configured for arm64-v8a with API 21. Verify the consuming application's minSdk and selected NDK.

## Integration checks
The CANIS workflow enforces the SDK/NDK preflight and records the checked source SHA, runner, ABI, API, and NDK revision in the job summary. See [IC integration contract](IC_INTEGRATION_CONTRACT.md) for gate definitions and the separate IC-1 cryptographic release-provenance requirements.
