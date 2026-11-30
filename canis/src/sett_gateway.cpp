#include "canis/sett_gateway.h"

namespace canis {
namespace alpha {

SettGateway::SettGateway(
    CompanionRegistry& registry,
    AlphaEngine& engine
)
    : registry_(registry), engine_(engine) {}

std::vector<CompanionProfile>
SettGateway::list_companions() const {
    return registry_.all();
}

bool SettGateway::get_companion(
    const std::string& id,
    CompanionProfile& result
) const {
    const CompanionProfile* profile = registry_.find(id);

    if (profile == 0) {
        return false;
    }

    result = *profile;
    return true;
}

SettInteractionResult SettGateway::interact(
    const std::string& id,
    const std::string& message
) {
    SettInteractionResult result;
    const CompanionProfile* profile = registry_.find(id);

    if (profile == 0) {
        return result;
    }

    result.found = true;
    result.companion_id = profile->id;
    result.companion_name = profile->name;

    // The engine enforces provider and memory consent.
    result.response = engine_.converse(*profile, message);

    // The engine's public API does not expose provider-use telemetry.
    // Do not claim an external provider was used.
    result.used_external_provider = false;

    return result;
}

void SettGateway::set_provider_consent(bool approved) {
    engine_.set_external_provider_consent(approved);
}

void SettGateway::set_memory_consent(bool approved) {
    engine_.set_memory_consent(approved);
}

bool SettGateway::delete_companion_memory(
    const std::string& companion_id
) {
    if (registry_.find(companion_id) == 0) {
        return false;
    }

    return engine_.delete_companion_memory(companion_id);
}

} // namespace alpha
} // namespace canis
