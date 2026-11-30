#include "stride/stride_core.h"
namespace stride {
BuildInfo build_info() {
#if defined(__ANDROID__)
  const bool android = true;
#else
  const bool android = false;
#endif
  BuildInfo info = {0, "C++11", android};
  return info;
}
bool is_valid_identifier(const std::string& value) {
  if (value.empty()) return false;
  for (std::size_t i = 0; i < value.size(); ++i) {
    const char c = value[i];
    const bool valid = (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') ||
                       (c >= '0' && c <= '9') || c == '_' || c == '-';
    if (!valid) return false;
  }
  return true;
}
}
