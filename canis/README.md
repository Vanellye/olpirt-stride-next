# CANIS Executive Engineer

Build the portable command-line self-check with the normal root build:

```sh
cmake -S . -B build -DCANIS_BUILD_EXECUTIVE=ON
cmake --build build --parallel
./build/canis/canis --self-check
ctest --test-dir build --output-on-failure
```

The executable is an offline validation worker, not an autonomous repository
writer. CI can compile and test it on host, Android NDK, and iOS simulator
toolchains. It does not deploy to devices, collect personal/animal data, or
change branches. Repository writes and merges remain explicit human actions.
