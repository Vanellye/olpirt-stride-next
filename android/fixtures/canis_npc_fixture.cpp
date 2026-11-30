#include "canis/alpha.h"
#include "canis/canis_c_api.h"

int main() {
  canis::alpha::CompanionRegistry registry;
  if (registry.all().size() != 3) return 1;
  if (!registry.find("YARO-0001")) return 2;
  if (!registry.find("CANIS-ORIG-0001")) return 3;
  if (!registry.find("CANIS-ORIG-0002")) return 4;
  if (canis_engine_version() == 0) return 5;
  (void)canis_validate_observation(1, 1);
  return 0;
}
