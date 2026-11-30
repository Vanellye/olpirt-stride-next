#ifndef CANIS_CORE_H
#define CANIS_CORE_H
#include <string>
namespace canis {
enum SignalKind { SIGNAL_ACTIVITY=0, SIGNAL_AMBIENT_TEMPERATURE_TREND=1,
                  SIGNAL_LOCATION_ZONE=2, SIGNAL_DEVICE_BATTERY=3 };
struct Observation { SignalKind kind; double value; long long timestamp_ms; bool valid; };
bool observation_is_usable(const Observation& observation);
std::string signal_name(SignalKind kind);
}
#endif
