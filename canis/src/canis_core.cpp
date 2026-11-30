#include "canis/canis_core.h"
namespace canis {
bool observation_is_usable(const Observation& observation) {
  return observation.valid && observation.timestamp_ms >= 0;
}
std::string signal_name(SignalKind kind) {
  switch (kind) {
    case SIGNAL_ACTIVITY: return "activity";
    case SIGNAL_AMBIENT_TEMPERATURE_TREND: return "ambient_temperature_trend";
    case SIGNAL_LOCATION_ZONE: return "location_zone";
    case SIGNAL_DEVICE_BATTERY: return "device_battery";
    default: return "unknown";
  }
}
}
