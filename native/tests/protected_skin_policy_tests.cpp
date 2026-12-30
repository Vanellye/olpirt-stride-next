#include "stride/protected_skin_policy.h"
#include <cassert>
#include <cstring>
int main() {
  using namespace stride::protected_skin;
  Gates g;
  assert(can_transition(CLOSED, PREVIEW, g));
  assert(!can_transition(PREVIEW, AUTHORIZED, g));
  g.user_consent = true;
  assert(can_transition(PREVIEW, AUTHORIZED, g));
  assert(!can_transition(AUTHORIZED, ACTIVE, g));
  g.identity_verified = true;
  g.transport_verified = true;
  assert(!can_transition(AUTHORIZED, ACTIVE, g));
  g.platform_ready = true;
  assert(can_transition(AUTHORIZED, ACTIVE, g));
  assert(can_transition(ACTIVE, FROZEN, Gates()));
  assert(!can_transition(FROZEN, ACTIVE, g));
  assert(!can_transition(FROZEN, RECOVERY, Gates()));
  assert(can_transition(FROZEN, RECOVERY, g));
  assert(can_transition(RECOVERY, CLOSED, Gates()));
  assert(std::strcmp(state_name(ACTIVE), "ACTIVE") == 0);
  return 0;
}
