# Build and validation

## Host build
Requirements: CMake 3.16+ and a C++11 compiler.
```sh
cmake -S . -B build -DSTRIDE_BUILD_TESTS=ON -DCANIS_BUILD_TESTS=ON
cmake --build build --parallel
ctest --test-dir build --output-on-failure
```

## Android NDK build
```sh
cmake -S . -B build-android \
  -DCMAKE_TOOLCHAIN_FILE="$ANDROID_NDK_HOME/build/cmake/android.toolchain.cmake" \
  -DANDROID_ABI=arm64-v8a -DANDROID_PLATFORM=android-21 \
  -DSTRIDE_BUILD_ANDROID_ADAPTER=ON
cmake --build build-android --parallel
```
Portable core remains C++11. The optional Android adapter sample uses API 21 as a practical baseline; verify the consuming app's minSdk and selected NDK. Validation has not yet been run here.
