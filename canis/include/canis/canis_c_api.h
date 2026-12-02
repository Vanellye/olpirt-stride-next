#ifndef CANIS_C_API_H
#define CANIS_C_API_H
#include <stddef.h>
#ifdef __cplusplus
extern "C" {
#endif
int canis_validate_observation(int valid, long long timestamp_ms);
const char* canis_engine_version(void);
size_t canis_hardware_target_count(void);
const char* canis_hardware_target_id(size_t index);
const char* canis_hardware_target_name(size_t index);
int canis_hardware_target_is_physical(size_t index);
int canis_hardware_target_is_quantum_capable(size_t index);
#ifdef __cplusplus
}
#endif
#endif
