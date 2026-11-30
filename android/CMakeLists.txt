add_library(stride_android SHARED src/stride_jni.cpp)
target_link_libraries(stride_android PRIVATE stride_core)
target_compile_features(stride_android PRIVATE cxx_std_11)

add_library(canis_android SHARED src/canis_jni.cpp)
target_link_libraries(canis_android PRIVATE canis_core)
target_compile_features(canis_android PRIVATE cxx_std_11)
