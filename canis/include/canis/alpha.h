#ifndef CANIS_ALPHA_H
#define CANIS_ALPHA_H
#include <string>
#include <vector>
namespace canis { namespace alpha {
struct Appearance { std::string palette, body_style, markings, eyes, signature_feature, presentation; };
struct CompanionProfile {
  std::string id, name, archetype, home, personality;
  Appearance appearance;
  bool original_companion;
};
class CompanionRegistry {
 public:
  CompanionRegistry();
  bool add(const CompanionProfile& profile);
  const CompanionProfile* find(const std::string& id) const;
  const std::vector<CompanionProfile>& all() const;
 private: std::vector<CompanionProfile> profiles_;
};
struct ChatMessage { std::string role, text; };
class ConversationProvider {
 public:
  virtual ~ConversationProvider() {}
  virtual bool available() const = 0;
  virtual std::string respond(const CompanionProfile&, const std::vector<ChatMessage>&, const std::string&) = 0;
};
// Host applications implement storage; CANIS core never writes personal data to disk itself.
class ConversationMemory {
 public:
  virtual ~ConversationMemory() {}
  virtual bool append(const std::string& companion_id, const ChatMessage& message) = 0;
  virtual bool erase(const std::string& companion_id) = 0;
};
struct AlphaConfig {
  bool allow_external_provider;
  bool memory_consent;
  AlphaConfig() : allow_external_provider(false), memory_consent(false) {}
};
class AlphaEngine {
 public:
  explicit AlphaEngine(const AlphaConfig& config);
  void set_external_provider(ConversationProvider* provider);
  void set_memory_store(ConversationMemory* memory);
  void set_external_provider_consent(bool approved);
  void set_memory_consent(bool approved);
  bool delete_companion_memory(const std::string& companion_id);
  std::string converse(const CompanionProfile&, const std::string& user_text);
  // Reports whether the returned answer actually came from the external provider.
  // The original overload remains available for source and binary compatibility.
  std::string converse(const CompanionProfile&, const std::string& user_text,
                       bool* used_external_provider);
  void clear_session();
 private:
  AlphaConfig config_;
  ConversationProvider* provider_;
  ConversationMemory* memory_;
  std::vector<ChatMessage> session_;
};
} }
#endif
