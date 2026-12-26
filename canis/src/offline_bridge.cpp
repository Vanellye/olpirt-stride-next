#include "canis/offline_bridge.h"
namespace canis { namespace offline {
LocalBridge::LocalBridge(std::size_t capacity) : capacity_(capacity), last_sequence_(0) {}
bool frame_is_valid(const Frame& f, std::size_t max_payload) {
  return f.version == 1 && f.sequence > 0 && !f.channel.empty() &&
    f.channel.size() <= 64 && f.payload.size() <= max_payload;
}
bool LocalBridge::publish(const Frame& f) {
  if (!frame_is_valid(f, 65536) || queue_.size() >= capacity_ ||
      f.sequence <= last_sequence_) return false;
  queue_.push_back(f); last_sequence_ = f.sequence; return true;
}
bool LocalBridge::receive(Frame* out) {
  if (!out || queue_.empty()) return false;
  *out = queue_.front(); queue_.erase(queue_.begin()); return true;
}
std::size_t LocalBridge::pending() const { return queue_.size(); }
void LocalBridge::reset() { queue_.clear(); last_sequence_ = 0; }
} }
