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
bool suitable_for_key_material(const Sample& sample, std::size_t required_bytes);
const char* source_name(SourceKind source);
} }
#endif
