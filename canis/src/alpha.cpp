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
AlphaEngine::AlphaEngine(const AlphaConfig& c)
  : config_(c), provider_(0), memory_(0), consent_authority_(0) {}
void AlphaEngine::set_external_provider(ConversationProvider* p) { provider_=p; }
void AlphaEngine::set_memory_store(ConversationMemory* m) { memory_=m; }
void AlphaEngine::set_consent_authority(const ConsentAuthority* a) { consent_authority_=a; }
void AlphaEngine::set_external_provider_consent(bool approved) { config_.allow_external_provider=approved; }
void AlphaEngine::set_memory_consent(bool approved) { config_.memory_consent=approved; }
bool AlphaEngine::has_consent(const std::string& id,const std::string& category) const {
  return consent_authority_ != 0 &&
         consent_authority_->has_active_grant(id, category);
}
bool AlphaEngine::delete_companion_memory(const std::string& id) {
  if (!memory_ || id.empty()) return false;
  return memory_->erase(id);
}
std::string AlphaEngine::converse(const CompanionProfile& pet,const std::string& input) {
  return converse(pet, input, 0);
}
std::string AlphaEngine::converse(const CompanionProfile& pet,const std::string& input,
                                  bool* used_external_provider) {
  if (used_external_provider) *used_external_provider = false;
  if (input.empty()) return "I'm here when you're ready to talk.";
  std::string answer;
  const bool provider_authorized =
      config_.allow_external_provider &&
      has_consent(pet.id, "external_provider");
  if (provider_authorized && provider_ && provider_->available()) {
    answer=provider_->respond(pet,session_,input);
    if (!answer.empty() && used_external_provider)
      *used_external_provider = true;
  }
  if (answer.empty())
    answer="Hello, I'm "+pet.name+". I can keep you company, explore ideas, and help with your next step. What would you like to talk about?";
  ChatMessage user_message={"user",input};
  ChatMessage assistant_message={"assistant",answer};
  session_.push_back(user_message);
  session_.push_back(assistant_message);
  const bool memory_authorized =
      config_.memory_consent && has_consent(pet.id, "memory");
  if (memory_authorized && memory_) {
    memory_->append(pet.id,user_message);
    memory_->append(pet.id,assistant_message);
  }
  return answer;
}
void AlphaEngine::clear_session() { session_.clear(); }
} }
