add_library(canis_core STATIC
  src/canis_core.cpp
  src/canis_c_api.cpp
)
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
endif()
