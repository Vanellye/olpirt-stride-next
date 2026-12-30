#include "stride/protected_skin_policy.h"
namespace stride { namespace protected_skin {
Gates::Gates() : user_consent(false), identity_verified(false),
  transport_verified(false), platform_ready(false) {}
bool can_transition(State from, State to, const Gates& g) {
  if (from == to) return true;
  if (to == FROZEN) return from == ACTIVE || from == AUTHORIZED || from == PREVIEW;
  if (from == CLOSED && to == PREVIEW) return true;
  if (from == PREVIEW && to == AUTHORIZED) return g.user_consent;
  if (from == AUTHORIZED && to == ACTIVE)
    return g.user_consent && g.identity_verified && g.transport_verified && g.platform_ready;
  if (from == FROZEN && to == RECOVERY) return g.user_consent && g.identity_verified;
  if (from == RECOVERY && to == CLOSED) return true;
  return false;
}
const char* state_name(State s) {
  switch (s) {
    case CLOSED: return "CLOSED";
    case PREVIEW: return "PREVIEW";
    case AUTHORIZED: return "AUTHORIZED";
    case ACTIVE: return "ACTIVE";
    case FROZEN: return "FROZEN";
    case RECOVERY: return "RECOVERY";
    default: return "UNKNOWN";
  }
}
} }
