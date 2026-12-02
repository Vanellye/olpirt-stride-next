#include "canis/hardware_targets.h"

#include <cstring>

namespace canis {
namespace hardware {
namespace {

const HardwareTarget kTargets[] = {
    {"android-fold7", "Samsung Galaxy Z Fold7", "Android / Termux / JNI",
     "local Android host bridge", kEdgeCompute, true, false, true,
     false, false, false, false, false},
    {"ios-iphone17pro", "Apple iPhone 17 Pro", "iOS / Swift / Objective-C++",
     "local iOS host bridge", kEdgeCompute, true, false, true,
     false, false, false, false, false},
    {"monster-bluetooth-speaker", "Monster Bluetooth speaker",
     "Bluetooth audio peripheral", "Android / iOS audio routing",
     kSensorPeripheral, true, false, false, true, false, false, false, true},
    {"schumann-resonance-generator", "Schumann resonance generator",
     "ELF signal-generation instrument", "user-configured USB / serial / network",
     kRfInstrument, true, false, false, true, true, true, true, true},
    {"android-generic", "Android device", "Android / JNI",
     "local Android host bridge", kController, true, false, true,
     false, false, false, false, false},
    {"ios-generic", "iOS device", "iOS / Swift / Objective-C++",
     "local iOS host bridge", kController, true, false, true,
     false, false, false, false, false},
    {"linux-host", "Linux workstation / SBC", "Linux",
     "local process / network", kEdgeCompute, true, false, true,
     false, false, false, false, false},
    {"macos-host", "macOS workstation", "macOS",
     "local process / network", kEdgeCompute, true, false, true,
     false, false, false, false, false},

    {"qick-zcu216", "AMD ZCU216 with QICK tProc v2",
     "AMD RFSoC / PYNQ / QICK",
     "QICK Python API / configured board connection",
     kQuantumControlPlatform, true, true, true,
     true, true, true, true, true},
    {"qick-zcu111", "AMD ZCU111 with QICK",
     "AMD RFSoC / PYNQ / QICK",
     "QICK Python API / configured board connection",
     kQuantumControlPlatform, true, true, true,
     true, true, true, true, true},
    {"qick-rfsoc4x2", "AMD RFSoC4x2 with QICK",
     "AMD RFSoC / PYNQ / QICK",
     "QICK Python API / configured board connection",
     kQuantumControlPlatform, true, true, true,
     true, true, true, true, true},

    {"ibm-quantum", "IBM Quantum QPU", "Remote quantum processor",
     "provider SDK / authenticated API", kQuantumProcessor, true, true,
     false, true, false, true, true, true},
    {"ionq-qpu", "IonQ QPU", "Remote trapped-ion processor",
     "provider SDK / authenticated API", kQuantumProcessor, true, true,
     false, true, false, true, true, true},
    {"rigetti-qpu", "Rigetti QPU", "Remote superconducting processor",
     "provider SDK / authenticated API", kQuantumProcessor, true, true,
     false, true, false, true, true, true},
    {"dwave-qpu", "D-Wave quantum annealer", "Remote quantum annealer",
     "provider SDK / authenticated API", kQuantumProcessor, true, true,
     false, true, false, true, true, true},

    {"usb-serial-instrument", "USB / serial instrument",
     "USB CDC / UART / vendor driver", "USB or serial", kRfInstrument,
     true, false, false, true, false, true, true, true},
    {"fpga-custom", "Custom FPGA target", "FPGA / vendor bitstream",
     "vendor runtime / PCIe / JTAG / network", kFpga, true, false, true,
     true, true, true, true, true},
    {"sdr-rf-instrument", "Software-defined radio / RF instrument",
     "SDR / RF front end", "vendor SDK / USB / Ethernet", kRfInstrument,
     true, false, false, true, true, true, true, true},
    {"sensor-peripheral", "Sensor peripheral", "I2C / SPI / BLE / USB",
     "permission-scoped device API", kSensorPeripheral, true, false, false,
     true, false, true, false, true},
    {"custom-network-device", "Custom network hardware",
     "User-defined embedded device", "authenticated network adapter",
     kCustomHardware, true, false, false, true, true, true, true, true},
    {"local-simulator", "Local reference simulator", "Host software",
     "in-process", kSimulator, false, false, true,
     false, false, false, false, false}
};

const std::size_t kTargetCount = sizeof(kTargets) / sizeof(kTargets[0]);

} // namespace

std::size_t hardware_target_count() { return kTargetCount; }

const HardwareTarget* hardware_target_at(std::size_t index) {
  return index < kTargetCount ? &kTargets[index] : 0;
}

const HardwareTarget* find_hardware_target(const char* id) {
  if (id == 0 || id[0] == '\0') return 0;
  for (std::size_t i = 0; i < kTargetCount; ++i) {
    if (std::strcmp(kTargets[i].id, id) == 0) return &kTargets[i];
  }
  return 0;
}

unsigned int hardware_execution_gate(const HardwareTarget& target,
                                     const RuntimeGate& gate) {
  unsigned int failures = kGateOk;
  if (!gate.enabled) failures |= kGateDisabled;
  if (!target.physical) failures |= kGateNotPhysical;
  if (target.requires_endpoint && !gate.endpoint_configured)
    failures |= kGateEndpointMissing;
  if (target.requires_firmware && !gate.firmware_verified)
    failures |= kGateFirmwareUnverified;
  if (target.requires_calibration && !gate.calibration_verified)
    failures |= kGateCalibrationUnverified;
  if (target.requires_interlocks && !gate.interlocks_verified)
    failures |= kGateInterlocksUnverified;
  if (target.requires_operator_approval && !gate.operator_approved)
    failures |= kGateOperatorApprovalMissing;
  return failures;
}

bool hardware_execution_ready(const HardwareTarget& target,
                              const RuntimeGate& gate) {
  return hardware_execution_gate(target, gate) == kGateOk;
}

} // namespace hardware
} // namespace canis
