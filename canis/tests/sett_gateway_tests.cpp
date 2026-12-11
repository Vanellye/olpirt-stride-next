#include "canis/sett_gateway.h"

#include <cassert>
#include <string>

class SettTestProvider
    : public canis::alpha::ConversationProvider {
public:
    bool available() const { return true; }
    std::string respond(
        const canis::alpha::CompanionProfile&,
        const std::vector<canis::alpha::ChatMessage>&,
        const std::string&
    ) { return "Sett provider response"; }
};

class SettTestMemory
    : public canis::alpha::ConversationMemory {
public:
    int writes;
    int erases;
    SettTestMemory() : writes(0), erases(0) {}
    bool append(const std::string&, const canis::alpha::ChatMessage&) {
        ++writes; return true;
    }
    bool erase(const std::string&) { ++erases; return true; }
};

class SettTestConsentAuthority
    : public canis::alpha::ConsentAuthority {
public:
    bool provider_granted;
    bool memory_granted;
    SettTestConsentAuthority() : provider_granted(false), memory_granted(false) {}
    bool has_active_grant(const std::string& companion_id,
                          const std::string& category) const {
        if (companion_id != "YARO-0001") return false;
        if (category == "external_provider") return provider_granted;
        if (category == "memory") return memory_granted;
        return false;
    }
};

int main() {
    using namespace canis::alpha;
    CompanionRegistry registry;
    AlphaConfig config;
    AlphaEngine engine(config);
    SettGateway gateway(registry, engine);

    SettTestConsentAuthority authority;
    engine.set_consent_authority(&authority);

    const std::vector<CompanionProfile> companions = gateway.list_companions();
    assert(companions.size() == 3);

    CompanionProfile yaro;
    assert(gateway.get_companion("YARO-0001", yaro));
    assert(yaro.name == "Yaro");
    assert(yaro.home == "YAROTERRA");
    assert(!gateway.get_companion("UNKNOWN", yaro));

    SettInteractionResult missing = gateway.interact("UNKNOWN", "hello");
    assert(!missing.found);
    assert(!missing.used_external_provider);

    SettTestProvider provider;
    engine.set_external_provider(&provider);

    // Local request switch alone cannot authorize an external provider.
    gateway.set_provider_consent(true);
    SettInteractionResult unverified = gateway.interact("YARO-0001", "No ledger proof");
    assert(unverified.found);
    assert(unverified.response.find("Hello, I'm Yaro.") == 0);
    assert(!unverified.used_external_provider);

    // A verified grant for Yaro and this category enables provider use.
    authority.provider_granted = true;
    SettInteractionResult external = gateway.interact("YARO-0001", "Provider test");
    assert(external.response == "Sett provider response");
    assert(external.used_external_provider);

    // The same grant cannot authorize another companion.
    SettInteractionResult moss = gateway.interact("CANIS-ORIG-0001", "Scoped test");
    assert(moss.found);
    assert(!moss.used_external_provider);

    SettTestMemory memory;
    engine.set_memory_store(&memory);

    // Local memory switch without ledger grant cannot persist.
    gateway.set_memory_consent(true);
    gateway.interact("YARO-0001", "No memory proof");
    assert(memory.writes == 0);

    authority.memory_granted = true;
    gateway.interact("YARO-0001", "Memory grant active");
    assert(memory.writes == 2);

    // Memory grant is also companion-scoped.
    gateway.interact("CANIS-ORIG-0001", "Do not persist Moss");
    assert(memory.writes == 2);

    assert(gateway.delete_companion_memory("YARO-0001"));
    assert(memory.erases == 1);
    assert(!gateway.delete_companion_memory("UNKNOWN"));

    // Revocation is observed by the authority on the next operation.
    authority.provider_granted = false;
    authority.memory_granted = false;
    SettInteractionResult revoked = gateway.interact("YARO-0001", "After revocation");
    assert(revoked.found);
    assert(!revoked.used_external_provider);
    assert(revoked.response.find("Hello, I'm Yaro.") == 0);
    assert(memory.writes == 2);

    gateway.set_provider_consent(false);
    gateway.set_memory_consent(false);
    return 0;
}
