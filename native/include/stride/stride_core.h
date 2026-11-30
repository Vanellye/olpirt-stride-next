#ifndef STRIDE_CORE_H
#define STRIDE_CORE_H
#include <string>
namespace stride {
struct BuildInfo { int api_level; const char* language_standard; bool android; };
BuildInfo build_info();
bool is_valid_identifier(const std::string& value);
}
#endif
