#include "canis/hardware_targets.h"

#include <cassert>

int main() {
  using namespace canis::hardware;

  assert(hardware_target_count() >= 18);
  assert(find_hardware_target("android-fold7") != 0);
  assert(find_hardware_target("ios-iphone17pro") != 0);
  assert(find_hardware_target("monster-bluetooth-speaker") != 0);
  assert(find_hardware_target("schumann-resonance-generator") != 0);
  assert(find_hardware_target("qick-zcu216") != 0);
  assert(find_hardware_target("ibm-quantum") != 0);
  assert(find_hardware_target("unregistered-device") == 0);
  assert(hardware_target_at(hardware_target_count()) == 0);

  const HardwareTarget* qick = find_hardware_target("qick-zcu216");
  assert(qick->physical);
  assert(qick->quantum_capable);
  assert(qick->requires_endpoint);
  assert(qick->requires_firmware);
  assert(qick->requires_calibration);
  assert(qick->requires_interlocks);
  assert(qick->requires_operator_approval);

  RuntimeGate closed = {false, false, false, false, false, false};
  assert(!hardware_execution_ready(*qick, closed));
  const unsigned int failures = hardware_execution_gate(*qick, closed);
  assert((failures & kGateDisabled) != 0);
  assert((failures & kGateEndpointMissing) != 0);
  assert((failures & kGateFirmwareUnverified) != 0);
  assert((failures & kGateCalibrationUnverified) != 0);
  assert((failures & kGateInterlocksUnverified) != 0);
  assert((failures & kGateOperatorApprovalMissing) != 0);

  RuntimeGate armed = {true, true, true, true, true, true};
  assert(hardware_execution_ready(*qick, armed));

  const HardwareTarget* phone = find_hardware_target("android-fold7");
  assert(phone->physical);
  assert(phone->supports_local_compute);
  assert(!phone->quantum_capable);
  assert(hardware_execution_ready(*phone, armed));

  const HardwareTarget* simulator = find_hardware_target("local-simulator");
  assert(!hardware_execution_ready(*simulator, armed));
  return 0;
}
