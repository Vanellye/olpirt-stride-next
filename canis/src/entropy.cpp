#include "canis/entropy.h"
namespace canis { namespace entropy {
bool suitable_for_key_material(const Sample& s, std::size_t required) {
  return required>0 && s.bytes.size()>=required && s.source_attested &&
    (s.source==OS_CSPRNG || s.source==QUANTUM_HARDWARE);
}
const char* source_name(SourceKind s) {
  switch(s) { case SOFTWARE_TEST:return "software-test"; case OS_CSPRNG:return "os-csprng";
    case QUANTUM_HARDWARE:return "quantum-hardware"; default:return "unknown"; }
}
} }
