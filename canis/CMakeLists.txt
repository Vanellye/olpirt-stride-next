add_library(canis_core STATIC
  src/canis_core.cpp
  src/canis_c_api.cpp
  src/alpha.cpp
  src/sett_gateway.cpp
  src/buddy_runtime.cpp
  src/durable_memory.cpp
)
if(ANDROID)
  # Set the shared-linker defaults before creating JNI targets. Android 15+
  # devices can use 16 KB pages; all AArch64 LOAD segments must be aligned.
  set(CMAKE_SHARED_LINKER_FLAGS
    "${CMAKE_SHARED_LINKER_FLAGS} -Wl,-z,max-page-size=16384 -Wl,-z,common-page-size=16384")
  set_target_properties(canis_core PROPERTIES POSITION_INDEPENDENT_CODE ON)
  add_library(canis_jni SHARED src/jni_memory_bridge.cpp)
  target_compile_features(canis_jni PRIVATE cxx_std_11)
  target_link_options(canis_jni PRIVATE
    "-Wl,-z,max-page-size=16384"
    "-Wl,-z,common-page-size=16384")
  target_link_libraries(canis_jni PRIVATE canis_core)
endif()
target_include_directories(canis_core PUBLIC ${CMAKE_CURRENT_SOURCE_DIR}/include)
target_compile_features(canis_core PUBLIC cxx_std_11)
target_link_libraries(canis_core PUBLIC stride_core)

if(CANIS_BUILD_EXECUTIVE AND NOT ANDROID AND NOT CMAKE_SYSTEM_NAME STREQUAL "iOS")
  add_executable(canis src/canis_cli.cpp)
  target_link_libraries(canis PRIVATE canis_core)
endif()

if(BUILD_TESTING AND CANIS_BUILD_TESTS AND NOT ANDROID AND NOT CMAKE_SYSTEM_NAME STREQUAL "iOS")
  add_executable(canis_core_tests tests/canis_core_tests.cpp)
  target_link_libraries(canis_core_tests PRIVATE canis_core)
  add_test(NAME canis_core_tests COMMAND canis_core_tests)

  add_executable(canis_alpha_tests tests/alpha_tests.cpp)
  target_link_libraries(canis_alpha_tests PRIVATE canis_core)
  add_test(NAME canis_alpha_tests COMMAND canis_alpha_tests)

  add_executable(canis_sett_gateway_tests tests/sett_gateway_tests.cpp)
  target_link_libraries(canis_sett_gateway_tests PRIVATE canis_core)
  add_test(NAME canis_sett_gateway_tests COMMAND canis_sett_gateway_tests)

  add_executable(canis_buddy_runtime_tests tests/buddy_runtime_tests.cpp)
  target_link_libraries(canis_buddy_runtime_tests PRIVATE canis_core)
  add_test(NAME canis_buddy_runtime_tests COMMAND canis_buddy_runtime_tests)

  add_executable(canis_durable_memory_tests tests/durable_memory_tests.cpp)
  target_link_libraries(canis_durable_memory_tests PRIVATE canis_core)
  add_test(NAME canis_durable_memory_tests COMMAND canis_durable_memory_tests)
endif()
