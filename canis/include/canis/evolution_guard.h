#ifndef CANIS_EVOLUTION_GUARD_H
#define CANIS_EVOLUTION_GUARD_H
#include <string>
#include <vector>
namespace canis { namespace evolution {
struct Proposal { std::string module; std::string base_version; std::string candidate_digest; std::string rationale; };
class IntegrityVerifier {
 public: virtual ~IntegrityVerifier() {} virtual bool verify(const Proposal& proposal)=0;
};
class Ledger {
 public:
  explicit Ledger(IntegrityVerifier* verifier);
  bool propose(const Proposal& proposal);
  const std::vector<Proposal>& proposals() const;
  static bool protected_module(const std::string& module);
 private: IntegrityVerifier* verifier_; std::vector<Proposal> proposals_;
};
} }
#endif
