#include <jni.h>
#include "canis/canis_c_api.h"
#include "canis/hardware_targets.h"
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

extern "C" JNIEXPORT jint JNICALL
Java_org_olpirt_canis_NativeBridge_nativeHardwareTargetCount(JNIEnv*, jclass) {
  return static_cast<jint>(canis_hardware_target_count());
}
extern "C" JNIEXPORT jstring JNICALL
Java_org_olpirt_canis_NativeBridge_nativeHardwareTargetId(
    JNIEnv* env, jclass, jint index) {
  const char* value = index < 0 ? 0 : canis_hardware_target_id(
      static_cast<size_t>(index));
  return value ? env->NewStringUTF(value) : 0;
}
extern "C" JNIEXPORT jstring JNICALL
Java_org_olpirt_canis_NativeBridge_nativeHardwareTargetName(
    JNIEnv* env, jclass, jint index) {
  const char* value = index < 0 ? 0 : canis_hardware_target_name(
      static_cast<size_t>(index));
  return value ? env->NewStringUTF(value) : 0;
}
extern "C" JNIEXPORT jboolean JNICALL
Java_org_olpirt_canis_NativeBridge_nativeHardwareTargetIsPhysical(
    JNIEnv*, jclass, jint index) {
  return index >= 0 && canis_hardware_target_is_physical(
      static_cast<size_t>(index)) ? JNI_TRUE : JNI_FALSE;
}
extern "C" JNIEXPORT jboolean JNICALL
Java_org_olpirt_canis_NativeBridge_nativeHardwareTargetIsQuantumCapable(
    JNIEnv*, jclass, jint index) {
  return index >= 0 && canis_hardware_target_is_quantum_capable(
      static_cast<size_t>(index)) ? JNI_TRUE : JNI_FALSE;
}

extern "C" JNIEXPORT jint JNICALL
Java_org_olpirt_canis_NativeBridge_nativeHardwareExecutionGate(
    JNIEnv*, jclass, jint index, jboolean enabled,
    jboolean endpointConfigured, jboolean firmwareVerified,
    jboolean calibrationVerified, jboolean interlocksVerified,
    jboolean operatorApproved) {
  if (index < 0) return static_cast<jint>(canis::hardware::kGateEndpointMissing);
  return static_cast<jint>(canis_hardware_target_execution_gate(
      static_cast<size_t>(index), enabled == JNI_TRUE,
      endpointConfigured == JNI_TRUE, firmwareVerified == JNI_TRUE,
      calibrationVerified == JNI_TRUE, interlocksVerified == JNI_TRUE,
      operatorApproved == JNI_TRUE));
}
