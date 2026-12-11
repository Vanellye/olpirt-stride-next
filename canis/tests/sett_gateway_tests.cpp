#include "canis/sett_gateway.h"

#include <cassert>
#include <string>

class SettTestProvider
    : public canis::alpha::ConversationProvider {
public:
    bool available() const {
        return true;
    }

    std::string respond(
        const canis::alpha::CompanionProfile&,
        const std::vector<canis::alpha::ChatMessage>&,
        const std::string&
    ) {
        return "Sett provider response";
    }
};

class SettTestMemory
    : public canis::alpha::ConversationMemory {
public:
    int writes;
    int erases;

    SettTestMemory() : writes(0), erases(0) {}

    bool append(
        const std::string&,
        const canis::alpha::ChatMessage&
    ) {
        ++writes;
        return true;
    }

    bool erase(const std::string&) {
        ++erases;
        return true;
    }
};

int main() {
    using namespace canis::alpha;

    CompanionRegistry registry;
    AlphaConfig config;
    AlphaEngine engine(config);
    SettGateway gateway(registry, engine);

    // Actual registry discovery.
    const std::vector<CompanionProfile> companions =
        gateway.list_companions();

    assert(companions.size() == 3);

    CompanionProfile yaro;
    assert(gateway.get_companion("YARO-0001", yaro));
    assert(yaro.name == "Yaro");
    assert(yaro.home == "YAROTERRA");

    assert(!gateway.get_companion("UNKNOWN", yaro));

    // Unknown companions cannot interact.
    SettInteractionResult missing =
        gateway.interact("UNKNOWN", "hello");

    assert(!missing.found);
    assert(!missing.used_external_provider);

    // External provider stays disabled by default.
    SettTestProvider provider;
    engine.set_external_provider(&provider);

    SettInteractionResult local =
        gateway.interact("YARO-0001", "Hello Yaro");

    assert(local.found);
    assert(local.companion_id == "YARO-0001");
    assert(local.companion_name == "Yaro");
    assert(local.response.find("Hello, I'm Yaro.") == 0);
    assert(!local.used_external_provider);

    // Explicit provider consent enables provider routing and accurate telemetry.
    gateway.set_provider_consent(true);

    SettInteractionResult external =
        gateway.interact("YARO-0001", "Provider test");

    assert(external.found);
    assert(external.response == "Sett provider response");
    assert(external.used_external_provider);

    // Memory is disabled until explicit consent.
    SettTestMemory memory;
    engine.set_memory_store(&memory);

    gateway.set_memory_consent(false);
    gateway.interact("YARO-0001", "Do not save this");

    assert(memory.writes == 0);

    gateway.set_memory_consent(true);
    gateway.interact("YARO-0001", "Save with consent");

    assert(memory.writes == 2);

    // Memory deletion is scoped to a known companion.
    assert(gateway.delete_companion_memory("YARO-0001"));
    assert(memory.erases == 1);

    assert(!gateway.delete_companion_memory("UNKNOWN"));

    // Revoke consent after testing.
    gateway.set_provider_consent(false);
    gateway.set_memory_consent(false);

    SettInteractionResult fallback =
        gateway.interact("YARO-0001", "Local fallback");

    assert(fallback.found);
    assert(fallback.response != "Sett provider response");
    assert(!fallback.used_external_provider);

    return 0;
}
