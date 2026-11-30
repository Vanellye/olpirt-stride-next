#include "stride/gy_abi.h"

extern "C" uint32_t gy0_abi_version(void) {
  return (static_cast<uint32_t>(GY_ABI_MAJOR) << 16) |
         (static_cast<uint32_t>(GY_ABI_MINOR) << 8) |
         static_cast<uint32_t>(GY_ABI_PATCH);
}
