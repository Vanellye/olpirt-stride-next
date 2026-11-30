#include <cstring>
#include <mutex>
#include <string>
#include <vector>

#include "../../canis/src/alpha.cpp"
#include "../../canis/src/sett_gateway.cpp"

namespace {

struct NativeEngine {
    canis::alpha::CompanionRegistry registry;
    canis::alpha::AlphaConfig config;
    canis::alpha::AlphaEngine engine;
    canis::alpha::SettGateway gateway;
    std::mutex mutex;

    NativeEngine() : engine(config), gateway(registry, engine) {}
};

NativeEngine& instance() {
    static NativeEngine value;
    return value;
}

int copy_value(const std::string& value, char* output, int capacity) {
    if (!output || capacity <= 0) return 0;
    if (value.size() + 1 > static_cast<unsigned int>(capacity)) return 0;

    std::memcpy(output, value.c_str(), value.size() + 1);
    return 1;
}

}

extern "C" {

int canis_native_companion_count() {
    NativeEngine& native = instance();
    std::lock_guard<std::mutex> lock(native.mutex);
    return static_cast<int>(native.gateway.list_companions().size());
}

int canis_native_companion_field(
    int index,
    int field,
    char* output,
    int capacity
) {
    if (index < 0) return 0;

    NativeEngine& native = instance();
    std::lock_guard<std::mutex> lock(native.mutex);

    const std::vector<canis::alpha::CompanionProfile> profiles =
        native.gateway.list_companions();

    if (static_cast<unsigned int>(index) >= profiles.size()) return 0;

    const canis::alpha::CompanionProfile& profile = profiles[index];

    if (field == 0) return copy_value(profile.id, output, capacity);
    if (field == 1) return copy_value(profile.name, output, capacity);
    if (field == 2) return copy_value(profile.archetype, output, capacity);
    if (field == 3) return copy_value(profile.home, output, capacity);
    if (field == 4) return copy_value(profile.personality, output, capacity);

    return 0;
}

int canis_native_interact(
    const char* companion_id,
    const char* message,
    char* output,
    int capacity
) {
    if (!companion_id || !message || !output || capacity <= 0) return 0;

    NativeEngine& native = instance();
    std::lock_guard<std::mutex> lock(native.mutex);

    const canis::alpha::SettInteractionResult result =
        native.gateway.interact(companion_id, message);

    if (!result.found) return -1;
    return copy_value(result.response, output, capacity);
}

void canis_native_set_provider_consent(int approved) {
    NativeEngine& native = instance();
    std::lock_guard<std::mutex> lock(native.mutex);
    native.gateway.set_provider_consent(approved == 1);
}

void canis_native_set_memory_consent(int approved) {
    NativeEngine& native = instance();
    std::lock_guard<std::mutex> lock(native.mutex);
    native.gateway.set_memory_consent(approved == 1);
}

}
