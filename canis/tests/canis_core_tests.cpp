#include "canis/canis_core.h"
#include <cassert>
int main() {
  canis::Observation observation = {canis::SIGNAL_ACTIVITY, 0.5, 1700000000000LL, true};
  assert(canis::observation_is_usable(observation));
  assert(canis::signal_name(canis::SIGNAL_ACTIVITY) == "activity");
  observation.valid = false;
  assert(!canis::observation_is_usable(observation));
  return 0;
}
