#include "stride/stride_core.h"
#include <cassert>
int main() {
  const stride::BuildInfo info = stride::build_info();
  assert(info.language_standard != 0);
  assert(stride::is_valid_identifier("CANIS-01"));
  assert(stride::is_valid_identifier("stride_core"));
  assert(!stride::is_valid_identifier(""));
  assert(!stride::is_valid_identifier("not valid"));
  return 0;
}
