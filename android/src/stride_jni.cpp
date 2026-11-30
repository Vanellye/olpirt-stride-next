#include <jni.h>
#include "stride/stride_core.h"
extern "C" JNIEXPORT jstring JNICALL
Java_org_olpirt_stride_NativeBridge_nativeBuildStandard(JNIEnv* env, jclass) {
  const stride::BuildInfo info = stride::build_info();
  return env->NewStringUTF(info.language_standard);
}
