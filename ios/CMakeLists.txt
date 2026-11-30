add_library(canis_ios STATIC src/CanisBridge.mm)
target_include_directories(canis_ios PUBLIC
  ${CMAKE_CURRENT_SOURCE_DIR}/include
  ${CMAKE_CURRENT_SOURCE_DIR}/../canis/include
)
target_link_libraries(canis_ios PUBLIC canis_core "-framework Foundation")
target_compile_features(canis_ios PUBLIC cxx_std_11)
set_target_properties(canis_ios PROPERTIES
  OBJCXX_STANDARD 11
  OBJCXX_STANDARD_REQUIRED YES
)
