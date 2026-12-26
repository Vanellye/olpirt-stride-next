add_library(canis_core STATIC
  src/canis_core.cpp
  src/canis_c_api.cpp
  src/alpha.cpp
  src/sett_gateway.cpp
  src/offline_bridge.cpp
  src/signal_lab.cpp
  src/entropy.cpp
  src/evolution_guard.cpp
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

  add_executable(canis_alpha_tests tests/alpha_tests.cpp)
  target_link_libraries(canis_alpha_tests PRIVATE canis_core)
  add_test(NAME canis_alpha_tests COMMAND canis_alpha_tests)

  add_executable(canis_sett_gateway_tests tests/sett_gateway_tests.cpp)
  target_link_libraries(canis_sett_gateway_tests PRIVATE canis_core)
  add_test(NAME canis_sett_gateway_tests COMMAND canis_sett_gateway_tests)

  add_executable(canis_offline_core_tests tests/offline_core_tests.cpp)
  target_link_libraries(canis_offline_core_tests PRIVATE canis_core)
  add_test(NAME canis_offline_core_tests COMMAND canis_offline_core_tests)
endif()
