#ifndef STRIDE_PROTECTED_SKIN_POLICY_H
#define STRIDE_PROTECTED_SKIN_POLICY_H
namespace stride { namespace protected_skin {
enum State { CLOSED, PREVIEW, AUTHORIZED, ACTIVE, FROZEN, RECOVERY };
struct Gates {
  bool user_consent;
  bool identity_verified;
  bool transport_verified;
  bool platform_ready;
  Gates();
};
bool can_transition(State from, State to, const Gates& gates);
const char* state_name(State state);
} }
#endif
