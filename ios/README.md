# CANIS iOS integration

The Objective-C++ bridge exposes the portable CANIS C API to Swift and Objective-C.
Add `ios/include/CanisBridge.h` and `ios/src/CanisBridge.mm` to an Xcode target,
and link the CMake-built `canis_core` static library. Set the target's
Objective-C++ language support and a supported iOS deployment target.

The bridge performs deterministic data validation only. The iOS host app must
request location/sensor permissions transparently, keep location processing
on-device where possible, and provide pause, disable, export, and delete controls.
No animal-worn testing or health/diagnostic claims are implied.
