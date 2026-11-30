#ifndef CANIS_SETT_GATEWAY_H
#define CANIS_SETT_GATEWAY_H

#include "canis/alpha.h"
#include <string>
#include <vector>

namespace canis {
namespace alpha {

struct SettInteractionResult {
    bool found;
    std::string companion_id;
    std::string companion_name;
    std::string response;
    bool used_external_provider;

    SettInteractionResult()
        : found(false), used_external_provider(false) {}
};

class SettGateway {
public:
    SettGateway(
        CompanionRegistry& registry,
        AlphaEngine& engine
    );

    std::vector<CompanionProfile> list_companions() const;

    bool get_companion(
        const std::string& id,
        CompanionProfile& result
    ) const;

    SettInteractionResult interact(
        const std::string& id,
        const std::string& message
    );

    void set_provider_consent(bool approved);
    void set_memory_consent(bool approved);

    bool delete_companion_memory(
        const std::string& companion_id
    );

private:
    CompanionRegistry& registry_;
    AlphaEngine& engine_;
};

} // namespace alpha
} // namespace canis

#endif
