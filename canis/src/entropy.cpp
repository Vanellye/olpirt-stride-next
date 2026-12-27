#include "canis/entropy.h"
#include <fstream>
#include <limits>
namespace canis { namespace entropy {
bool SystemEntropySource::fill(std::size_t count, Sample* out) {
  if (!out || count == 0 || count > 1024 * 1024 ||
      count > static_cast<std::size_t>((std::numeric_limits<std::streamsize>::max)()))
    return false;
  std::ifstream random_device("/dev/urandom", std::ios::in | std::ios::binary);
  if (!random_device) return false;
  Sample sample;
  sample.source = OS_CSPRNG;
  sample.bytes.resize(count);
  sample.source_attested = false;
  random_device.read(reinterpret_cast<char*>(&sample.bytes[0]),
                     static_cast<std::streamsize>(count));
  if (!random_device || static_cast<std::size_t>(random_device.gcount()) != count)
    return false;
  sample.source_attested = true;
  *out = sample;
  return true;
}
VerifiedQuantumEntropySource::VerifiedQuantumEntropySource(
    QuantumDeviceAdapter* device, QuantumAttestationVerifier* verifier)
    : device_(device), verifier_(verifier) {}
bool VerifiedQuantumEntropySource::fill(std::size_t count, Sample* out) {
  if (!out || !device_ || !verifier_ || count == 0 || count > 1024 * 1024)
    return false;
  std::vector<unsigned char> bytes;
  std::string provider_id, attestation;
  if (!device_->read(count, &bytes, &provider_id, &attestation) ||
      bytes.size() != count || provider_id.empty() || attestation.empty() ||
      !verifier_->verify(provider_id, bytes, attestation))
    return false;
  Sample sample;
  sample.source = QUANTUM_HARDWARE;
  sample.bytes.swap(bytes);
  sample.source_attested = true;
  *out = sample;
  return true;
}
bool suitable_for_key_material(const Sample& s, std::size_t required) {
  return required>0 && s.bytes.size()>=required && s.source_attested &&
    (s.source==OS_CSPRNG || s.source==QUANTUM_HARDWARE);
}
const char* source_name(SourceKind s) {
  switch(s) { case SOFTWARE_TEST:return "software-test"; case OS_CSPRNG:return "os-csprng";
    case QUANTUM_HARDWARE:return "quantum-hardware"; default:return "unknown"; }
}
} }
