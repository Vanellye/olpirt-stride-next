add_library(protected_skin_policy INTERFACE)
target_include_directories(protected_skin_policy INTERFACE ${CMAKE_CURRENT_SOURCE_DIR}/include)
target_compile_features(protected_skin_policy INTERFACE cxx_std_11)

if(BUILD_TESTING AND STRIDE_BUILD_TESTS)
  add_executable(protected_skin_policy_tests tests/policy_tests.cpp)
  target_link_libraries(protected_skin_policy_tests PRIVATE protected_skin_policy)
  add_test(NAME protected_skin_policy_tests COMMAND protected_skin_policy_tests)
endif()
