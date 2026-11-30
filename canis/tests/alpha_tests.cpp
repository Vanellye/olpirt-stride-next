#include "canis/alpha.h"
#include <cassert>
class TestProvider : public canis::alpha::ConversationProvider {
 public:
  bool available() const { return true; }
  std::string respond(const canis::alpha::CompanionProfile&,const std::vector<canis::alpha::ChatMessage>&,const std::string&) { return "Provider response"; }
};
int main() {
  canis::alpha::CompanionRegistry registry;
  assert(registry.all().size()==3);
  const canis::alpha::CompanionProfile* yaro=registry.find("YARO-0001");
  assert(yaro && yaro->home=="YAROTERRA" && yaro->appearance.presentation=="both");
  assert(registry.find("CANIS-ORIG-0001") && registry.find("CANIS-ORIG-0002"));
  canis::alpha::AlphaConfig local_config;
  canis::alpha::AlphaEngine local(local_config);
  assert(local.converse(*yaro,"hello")!="Provider response");
  TestProvider provider; local.set_external_provider(&provider);
  assert(local.converse(*yaro,"hello")!="Provider response");
  canis::alpha::AlphaConfig hybrid_config; hybrid_config.allow_external_provider=true;
  canis::alpha::AlphaEngine hybrid(hybrid_config); hybrid.set_external_provider(&provider);
  assert(hybrid.converse(*yaro,"hello")=="Provider response");
  hybrid.clear_session();
  return 0;
}
