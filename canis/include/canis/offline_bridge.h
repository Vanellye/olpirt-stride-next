#ifndef CANIS_OFFLINE_BRIDGE_H
#define CANIS_OFFLINE_BRIDGE_H
#include <cstddef>
#include <string>
#include <vector>
namespace canis { namespace offline {
struct Frame { unsigned int version; unsigned long long sequence; std::string channel; std::string payload; };
class LocalBridge {
 public:
  explicit LocalBridge(std::size_t capacity);
  bool publish(const Frame& frame);
  bool receive(Frame* out);
  std::size_t pending() const;
  void reset();
 private:
  std::size_t capacity_;
  std::vector<Frame> queue_;
  unsigned long long last_sequence_;
};
bool frame_is_valid(const Frame& frame, std::size_t max_payload);
} }
#endif
