#ifndef GY_ABI_H
#define GY_ABI_H
#include <stdint.h>

/* Ɣơ ABI v0: stable C boundary. */
#define GY_ABI_MAJOR 0
#define GY_ABI_MINOR 1
#define GY_ABI_PATCH 0
#define GY_ABI_NAMESPACE "GY_ABI_0"

#ifdef __cplusplus
extern "C" {
#endif

typedef int32_t gy0_i32;
typedef int64_t gy0_i64;
uint32_t gy0_abi_version(void);

#ifdef __cplusplus
}
#endif
#endif
