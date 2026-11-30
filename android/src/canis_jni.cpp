#include <jni.h>
#include "canis/canis_c_api.h"
extern "C" JNIEXPORT jboolean JNICALL
Java_org_olpirt_canis_NativeBridge_nativeValidateObservation(
    JNIEnv*, jclass, jboolean valid, jlong timestamp_ms) {
  return canis_validate_observation(valid == JNI_TRUE ? 1 : 0,
                                    static_cast<long long>(timestamp_ms))
             ? JNI_TRUE : JNI_FALSE;
}
extern "C" JNIEXPORT jstring JNICALL
Java_org_olpirt_canis_NativeBridge_nativeVersion(JNIEnv* env, jclass) {
  return env->NewStringUTF(canis_engine_version());
}
