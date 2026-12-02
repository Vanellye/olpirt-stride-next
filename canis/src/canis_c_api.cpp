#include "canis/canis_c_api.h"
#include "canis/canis_core.h"
#include "canis/hardware_targets.h"
int canis_validate_observation(int valid, long long timestamp_ms) {
  const canis::Observation observation = {
    canis::SIGNAL_ACTIVITY, 0.0, timestamp_ms, valid != 0
  };
  return canis::observation_is_usable(observation) ? 1 : 0;
}
const char* canis_engine_version(void) { return "0.1.0"; }

size_t canis_hardware_target_count(void) {
  return canis::hardware::hardware_target_count();
}
const char* canis_hardware_target_id(size_t index) {
  const canis::hardware::HardwareTarget* target =
      canis::hardware::hardware_target_at(index);
  return target ? target->id : 0;
}
const char* canis_hardware_target_name(size_t index) {
  const canis::hardware::HardwareTarget* target =
      canis::hardware::hardware_target_at(index);
  return target ? target->name : 0;
}
int canis_hardware_target_is_physical(size_t index) {
  const canis::hardware::HardwareTarget* target =
      canis::hardware::hardware_target_at(index);
  return target && target->physical ? 1 : 0;
}
int canis_hardware_target_is_quantum_capable(size_t index) {
  const canis::hardware::HardwareTarget* target =
      canis::hardware::hardware_target_at(index);
  return target && target->quantum_capable ? 1 : 0;
}

unsigned int canis_hardware_target_execution_gate(
    size_t index, int enabled, int endpoint_configured,
    int firmware_verified, int calibration_verified,
    int interlocks_verified, int operator_approved) {
  const canis::hardware::HardwareTarget* target =
      canis::hardware::hardware_target_at(index);
  if (target == 0) return canis::hardware::kGateEndpointMissing;
  const canis::hardware::RuntimeGate gate = {
    enabled != 0,
    endpoint_configured != 0,
    firmware_verified != 0,
    calibration_verified != 0,
    interlocks_verified != 0,
    operator_approved != 0
  };
  return canis::hardware::hardware_execution_gate(*target, gate);
}
