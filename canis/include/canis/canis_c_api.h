#ifndef CANIS_C_API_H
#define CANIS_C_API_H
#ifdef __cplusplus
extern "C" {
#endif
int canis_validate_observation(int valid, long long timestamp_ms);
const char* canis_engine_version(void);
#ifdef __cplusplus
}
#endif
#endif
