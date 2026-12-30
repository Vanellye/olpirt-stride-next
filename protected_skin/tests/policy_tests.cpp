#include "protected_skin/policy.hpp"
#include <cassert>
#include <iostream>

using namespace protected_skin;

static Capability approved_capability() {
  Capability c;
  c.action = "sync";
  c.destination = "endpoint-A";
  c.data_class = "metadata";
  c.expires_at = 100;
  c.explicitly_approved = true;
  return c;
}

int main() {
  Policy p;
  assert(p.state() == State::Closed);
  assert(p.evaluate("sync", "endpoint-A", "metadata", 1) == Decision::Deny);
  assert(p.transition(Action::Preview));
  Capability c = approved_capability();
  assert(p.stage(c));
  assert(p.transition(Action::Approve));
  assert(p.transition(Action::Activate));
  assert(p.evaluate("sync", "endpoint-A", "metadata", 99) == Decision::Allow);
  assert(p.evaluate("sync", "endpoint-B", "metadata", 99) == Decision::Deny);
  assert(p.evaluate("sync", "endpoint-A", "payload", 99) == Decision::Deny);
  assert(p.evaluate("delete", "endpoint-A", "metadata", 99) == Decision::Deny);
  assert(p.evaluate("sync", "endpoint-A", "metadata", 100) == Decision::Deny);
  assert(p.transition(Action::Freeze));
  assert(p.state() == State::Frozen);
  assert(p.evaluate("sync", "endpoint-A", "metadata", 10) == Decision::Deny);
  assert(p.transition(Action::BeginRecovery));
  assert(p.evaluate("recovery", "signed-recovery", "control", 10) ==
         Decision::NeedsApproval);
  assert(p.evaluate("recovery", "untrusted-host", "control", 10) == Decision::Deny);
  assert(p.transition(Action::EndRecovery));
  assert(p.state() == State::Closed);
  Policy no_approval;
  assert(no_approval.transition(Action::Preview));
  c.explicitly_approved = false;
  assert(!no_approval.stage(c));
  assert(!no_approval.transition(Action::Approve));
  assert(no_approval.state() == State::Preview);
  Policy invalid;
  assert(!invalid.transition(Action::Activate));
  assert(!invalid.transition(Action::Approve));
  std::cout << "Protected Skin policy test harness: PASS\n";
  return 0;
}
