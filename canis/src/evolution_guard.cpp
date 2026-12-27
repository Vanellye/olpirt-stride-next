#include "canis/evolution_guard.h"
namespace canis { namespace evolution {
Ledger::Ledger(IntegrityVerifier* v) : verifier_(v) {}
bool Ledger::protected_module(const std::string& m) {
  return m=="trust-anchors" || m=="canonical-language-records" ||
    m=="ownership-records" || m=="security-policy" || m=="consent-ledger";
}
bool Ledger::propose(const Proposal& p) {
  if (!verifier_ || p.module.empty() || p.base_version.empty() ||
      p.candidate_digest.empty() || p.rationale.empty() || protected_module(p.module) ||
      !verifier_->verify(p)) return false;
  proposals_.push_back(p); return true;
}
const std::vector<Proposal>& Ledger::proposals() const { return proposals_; }
} }
