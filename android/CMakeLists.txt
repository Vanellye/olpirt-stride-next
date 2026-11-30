add_library(stride_android SHARED src/stride_jni.cpp)
target_link_libraries(stride_android PRIVATE stride_core)
target_compile_features(stride_android PRIVATE cxx_std_11)

add_library(canis_android SHARED src/canis_jni.cpp)
target_link_libraries(canis_android PRIVATE canis_core)
target_compile_features(canis_android PRIVATE cxx_std_11)

# NPC = Native Platform Contract: a compile/link fixture for the shared
# CANIS API and original companion registry. Cross-compiled, never executed
# on the host runner; it does not emulate or replace the Android NDK.
add_executable(canis_android_npc_fixture fixtures/canis_npc_fixture.cpp)
target_link_libraries(canis_android_npc_fixture PRIVATE canis_core)
target_compile_features(canis_android_npc_fixture PRIVATE cxx_std_11)
