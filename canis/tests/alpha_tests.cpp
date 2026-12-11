#include "canis/alpha.h"
#include <cassert>

class TestProvider : public canis::alpha::ConversationProvider {
 public:
  bool available() const { return true; }
  std::string respond(const canis::alpha::CompanionProfile&,
                      const std::vector<canis::alpha::ChatMessage>&,
                      const std::string&) { return "Provider response"; }
};
class TestMemory : public canis::alpha::ConversationMemory {
 public:
  int writes;
  int erases;
  TestMemory() : writes(0), erases(0) {}
  bool append(const std::string&,const canis::alpha::ChatMessage&) { ++writes; return true; }
  bool erase(const std::string&) { ++erases; return true; }
};
class TestConsent : public canis::alpha::ConsentAuthority {
 public:
  bool provider;
  bool memory;
  TestConsent() : provider(false), memory(false) {}
  bool has_active_grant(const std::string& id,const std::string& category) const {
    if (id != "YARO-0001") return false;
    if (category == "external_provider") return provider;
    if (category == "memory") return memory;
    return false;
  }
};
int main() {
  using namespace canis::alpha;
  CompanionRegistry registry;
  assert(registry.all().size()==3);
  const CompanionProfile* yaro=registry.find("YARO-0001");
  assert(yaro && yaro->home=="YAROTERRA" && yaro->appearance.presentation=="both");
  assert(registry.find("CANIS-ORIG-0001") && registry.find("CANIS-ORIG-0002"));

  TestProvider provider;
  TestConsent consent;
  AlphaConfig local_config;
  AlphaEngine local(local_config);
  local.set_external_provider(&provider);
  local.set_consent_authority(&consent);
  local.set_external_provider_consent(true);
  assert(local.converse(*yaro,"hello")!="Provider response");

  AlphaConfig hybrid_config;
  AlphaEngine hybrid(hybrid_config);
  hybrid.set_external_provider(&provider);
  hybrid.set_consent_authority(&consent);
  hybrid.set_external_provider_consent(true);
  assert(hybrid.converse(*yaro,"hello")!="Provider response");
  consent.provider=true;
  bool used=false;
  assert(hybrid.converse(*yaro,"hello",&used)=="Provider response");
  assert(used);

  TestMemory memory;
  hybrid.set_memory_store(&memory);
  hybrid.set_memory_consent(true);
  hybrid.converse(*yaro,"remember this only with consent");
  assert(memory.writes==0);
  consent.memory=true;
  hybrid.converse(*yaro,"save this with consent");
  assert(memory.writes==2);
  assert(hybrid.delete_companion_memory(yaro->id));
  assert(memory.erases==1);

  consent.provider=false;
  used=true;
  assert(hybrid.converse(*yaro,"provider revoked",&used)!="Provider response");
  assert(!used);
  hybrid.clear_session();
  return 0;
}
