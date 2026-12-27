#ifndef CANIS_ENTROPY_H
#define CANIS_ENTROPY_H
#include <cstddef>
#include <string>
#include <vector>
namespace canis { namespace entropy {
enum SourceKind { SOFTWARE_TEST=0, OS_CSPRNG=1, QUANTUM_HARDWARE=2 };
struct Sample { SourceKind source; std::vector<unsigned char> bytes; bool source_attested; };
class EntropySource {
 public: virtual ~EntropySource() {} virtual bool fill(std::size_t count, Sample* out)=0;
};
class SystemEntropySource : public EntropySource {
 public: bool fill(std::size_t count, Sample* out);
};
class QuantumDeviceAdapter {
 public:
  virtual ~QuantumDeviceAdapter() {}
  virtual bool read(std::size_t count, std::vector<unsigned char>* bytes,
                    std::string* provider_id, std::string* attestation)=0;
};
class QuantumAttestationVerifier {
 public:
  virtual ~QuantumAttestationVerifier() {}
  virtual bool verify(const std::string& provider_id,
                      const std::vector<unsigned char>& bytes,
                      const std::string& attestation)=0;
};
class VerifiedQuantumEntropySource : public EntropySource {
 public:
  VerifiedQuantumEntropySource(QuantumDeviceAdapter* device,
                               QuantumAttestationVerifier* verifier);
  bool fill(std::size_t count, Sample* out);
 private:
  QuantumDeviceAdapter* device_;
  QuantumAttestationVerifier* verifier_;
};
bool suitable_for_key_material(const Sample& sample, std::size_t required_bytes);
const char* source_name(SourceKind source);
} }
#endif
