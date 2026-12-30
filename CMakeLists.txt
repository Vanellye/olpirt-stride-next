cmake_minimum_required(VERSION 3.16)
project(olpirt_stride_next VERSION 0.1.0 LANGUAGES CXX)

option(STRIDE_BUILD_TESTS "Build portable unit tests" ON)
option(STRIDE_BUILD_ANDROID_ADAPTER "Build the Android JNI adapter" OFF)
option(CANIS_BUILD_TESTS "Build CANIS core tests" ON)
option(CANIS_BUILD_EXECUTIVE "Build the CANIS host validation executable" ON)
option(STRIDE_ENABLE_WARNINGS "Enable strict compiler warnings" ON)

set(CMAKE_CXX_STANDARD 11)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

include(CTest)
add_subdirectory(native)
add_subdirectory(canis)
add_subdirectory(protected_skin)

if(ANDROID AND STRIDE_BUILD_ANDROID_ADAPTER)
  add_subdirectory(android)
elseif(STRIDE_BUILD_ANDROID_ADAPTER)
  message(FATAL_ERROR "STRIDE_BUILD_ANDROID_ADAPTER=ON requires an Android NDK toolchain.")
endif()

if(APPLE OR CMAKE_SYSTEM_NAME STREQUAL "iOS")
  enable_language(OBJCXX)
  add_subdirectory(ios)
endif()
