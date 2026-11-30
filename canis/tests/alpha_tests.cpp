#include "canis/alpha.h"
#include <cassert>
class TestProvider : public canis::alpha::ConversationProvider {
 public:
  bool available() const { return true; }
  std::string respond(const canis::alpha::CompanionProfile&,const std::vector<canis::alpha::ChatMessage>&,const std::string&) { return "Provider response"; }
};
class TestMemory : public canis::alpha::ConversationMemory {
 public:
  int writes;
  int erases;
  TestMemory() : writes(0), erases(0) {}
  bool append(const std::string&,const canis::alpha::ChatMessage&) { ++writes; return true; }
  bool erase(const std::string&) { ++erases; return true; }
};
int main() {
  canis::alpha::CompanionRegistry registry;
  assert(registry.all().size()==3);
  const canis::alpha::CompanionProfile* yaro=registry.find("YARO-0001");
  assert(yaro && yaro->home=="YAROTERRA" && yaro->appearance.presentation=="both");
  assert(registry.find("CANIS-ORIG-0001") && registry.find("CANIS-ORIG-0002"));
  TestProvider provider;
  canis::alpha::AlphaConfig local_config;
  canis::alpha::AlphaEngine local(local_config);
  local.set_external_provider(&provider);
  assert(local.converse(*yaro,"hello")!="Provider response");
  canis::alpha::AlphaConfig hybrid_config;
  hybrid_config.allow_external_provider=true;
  canis::alpha::AlphaEngine hybrid(hybrid_config);
  hybrid.set_external_provider(&provider);
  assert(hybrid.converse(*yaro,"hello")=="Provider response");
  TestMemory memory;
  hybrid.set_memory_store(&memory);
  hybrid.converse(*yaro,"remember this only with consent");
  assert(memory.writes==0);
  hybrid.set_memory_consent(true);
  hybrid.converse(*yaro,"save this with consent");
  assert(memory.writes==2);
  assert(hybrid.delete_companion_memory(yaro->id));
  assert(memory.erases==1);
  hybrid.clear_session();
  return 0;
}
