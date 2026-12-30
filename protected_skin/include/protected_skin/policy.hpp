#ifndef PROTECTED_SKIN_POLICY_HPP
#define PROTECTED_SKIN_POLICY_HPP

#include <cstdint>
#include <string>

namespace protected_skin {

enum class State { Closed, Preview, Authorized, Active, Frozen, Recovery };
enum class Decision { Deny, Allow, NeedsApproval };
enum class Action { Preview, Approve, Activate, Freeze, Close, BeginRecovery, EndRecovery };

struct Capability {
  std::string action;
  std::string destination;
  std::string data_class;
  std::uint64_t expires_at;
  bool explicitly_approved;
  Capability() : expires_at(0), explicitly_approved(false) {}
};

class Policy {
 public:
  Policy() : state_(State::Closed), has_capability_(false) {}
  State state() const { return state_; }

  bool transition(Action action) {
    switch (action) {
      case Action::Preview:
        if (state_ != State::Closed && state_ != State::Preview) return false;
        state_ = State::Preview; clear_capability(); return true;
      case Action::Approve:
        if (state_ != State::Preview || !has_capability_ ||
            !capability_.explicitly_approved) return false;
        state_ = State::Authorized; return true;
      case Action::Activate:
        if (state_ != State::Authorized || !has_capability_) return false;
        state_ = State::Active; return true;
      case Action::Freeze:
        if (state_ == State::Closed) return false;
        state_ = State::Frozen; clear_capability(); return true;
      case Action::Close:
        state_ = State::Closed; clear_capability(); return true;
      case Action::BeginRecovery:
        if (state_ != State::Frozen && state_ != State::Closed) return false;
        state_ = State::Recovery; clear_capability(); return true;
      case Action::EndRecovery:
        if (state_ != State::Recovery) return false;
        state_ = State::Closed; clear_capability(); return true;
    }
    return false;
  }

  bool stage(const Capability& capability) {
    if (state_ != State::Preview || capability.action.empty() ||
        capability.destination.empty() || capability.data_class.empty() ||
        !capability.explicitly_approved) return false;
    capability_ = capability;
    has_capability_ = true;
    return true;
  }

  Decision evaluate(const std::string& action, const std::string& destination,
                    const std::string& data_class, std::uint64_t now) const {
    if (state_ == State::Recovery) {
      if (action == "recovery" && destination == "signed-recovery" &&
          data_class == "control") return Decision::NeedsApproval;
      return Decision::Deny;
    }
    if (state_ != State::Active || !has_capability_) return Decision::Deny;
    if (now >= capability_.expires_at) return Decision::Deny;
    if (action != capability_.action || destination != capability_.destination ||
        data_class != capability_.data_class) return Decision::Deny;
    return Decision::Allow;
  }

 private:
  void clear_capability() {
    has_capability_ = false;
    capability_ = Capability();
  }
  State state_;
  bool has_capability_;
  Capability capability_;
};

}  // namespace protected_skin

#endif
