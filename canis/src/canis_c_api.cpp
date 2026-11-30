#include "canis/canis_c_api.h"
#include "canis/canis_core.h"
int canis_validate_observation(int valid, long long timestamp_ms) {
  const canis::Observation observation = {
    canis::SIGNAL_ACTIVITY, 0.0, timestamp_ms, valid != 0
  };
  return canis::observation_is_usable(observation) ? 1 : 0;
}
const char* canis_engine_version(void) { return "0.1.0"; }
