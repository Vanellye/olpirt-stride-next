#ifndef CANIS_HARDWARE_TARGETS_H
#define CANIS_HARDWARE_TARGETS_H

#include <cstddef>

namespace canis {
namespace hardware {

enum TargetKind {
  kController,
  kEdgeCompute,
  kQuantumControlPlatform,
  kQuantumProcessor,
  kFpga,
  kRfInstrument,
  kSensorPeripheral,
  kAudioPeripheral,
  kSimulator,
  kCustomHardware
};

struct HardwareTarget {
  const char* id;
  const char* name;
  const char* platform;
  const char* transport;
  TargetKind kind;
  bool physical;
  bool quantum_capable;
  bool supports_local_compute;
  bool requires_endpoint;
  bool requires_firmware;
  bool requires_calibration;
  bool requires_interlocks;
  bool requires_operator_approval;
};

struct RuntimeGate {
  bool enabled;
  bool endpoint_configured;
  bool firmware_verified;
  bool calibration_verified;
  bool interlocks_verified;
  bool operator_approved;
};

enum GateFailure {
  kGateOk = 0,
  kGateDisabled = 1,
  kGateEndpointMissing = 2,
  kGateFirmwareUnverified = 4,
  kGateCalibrationUnverified = 8,
  kGateInterlocksUnverified = 16,
  kGateOperatorApprovalMissing = 32,
  kGateNotPhysical = 64,
  kGateUnknownTarget = 128
};

std::size_t hardware_target_count();
const HardwareTarget* hardware_target_at(std::size_t index);
const HardwareTarget* find_hardware_target(const char* id);
unsigned int hardware_execution_gate(const HardwareTarget& target,
                                     const RuntimeGate& gate);
bool hardware_execution_ready(const HardwareTarget& target,
                              const RuntimeGate& gate);

} // namespace hardware
} // namespace canis

#endif
