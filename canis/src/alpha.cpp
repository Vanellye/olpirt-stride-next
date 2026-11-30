#include "canis/alpha.h"
namespace canis { namespace alpha {
CompanionRegistry::CompanionRegistry() {
  CompanionProfile yaro = {"YARO-0001","Yaro","cosmic companion","YAROTERRA",
    "curious, gentle, imaginative, and encouraging",
    {"violet and midnight blue","starlight form","golden constellations","galaxy eyes",
     "crystalline heart, celestial rings, luminous cosmic tail","both"},false};
  add(yaro);
  CompanionProfile moss = {"CANIS-ORIG-0001","Moss","nature companion","Verdant Hollow",
    "patient, observant, playful, and supportive",
    {"emerald and warm earth","soft woodland spirit","leaf and bioluminescent patterns","warm green",
     "glowing seed pendant","both"},true};
  add(moss);
  CompanionProfile circuit = {"CANIS-ORIG-0002","Circuit","synthetic companion","Aster Station",
    "inventive, analytical, friendly, and helpful",
    {"silver and electric blue","small modular robot-animal","subtle illuminated circuit traces","soft blue light",
     "animated antenna and expressive display","both"},true};
  add(circuit);
}
bool CompanionRegistry::add(const CompanionProfile& p) {
  if (p.id.empty() || p.name.empty() || find(p.id)) return false;
  profiles_.push_back(p); return true;
}
const CompanionProfile* CompanionRegistry::find(const std::string& id) const {
  for (std::vector<CompanionProfile>::const_iterator i=profiles_.begin();i!=profiles_.end();++i)
    if (i->id==id) return &(*i);
  return 0;
}
const std::vector<CompanionProfile>& CompanionRegistry::all() const { return profiles_; }
AlphaEngine::AlphaEngine(const AlphaConfig& c) : config_(c), provider_(0) {}
void AlphaEngine::set_external_provider(ConversationProvider* p) { provider_=p; }
std::string AlphaEngine::converse(const CompanionProfile& pet,const std::string& input) {
  if (input.empty()) return "I'm here when you're ready to talk.";
  std::string answer;
  if (config_.allow_external_provider && provider_ && provider_->available())
    answer=provider_->respond(pet,session_,input);
  if (answer.empty())
    answer="Hello, I'm "+pet.name+". I can keep you company, explore ideas, and help with your next step. What would you like to talk about?";
  session_.push_back(ChatMessage{"user",input});
  session_.push_back(ChatMessage{"assistant",answer});
  // Context is session-only; persistent storage requires a consent-aware adapter.
  return answer;
}
void AlphaEngine::clear_session() { session_.clear(); }
} }
