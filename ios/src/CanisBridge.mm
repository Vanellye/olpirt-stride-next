#import "CanisBridge.h"
#include "canis/canis_c_api.h"

@implementation CanisBridge
+ (BOOL)validateObservation:(BOOL)valid timestampMilliseconds:(int64_t)timestampMs {
  return canis_validate_observation(valid ? 1 : 0, (long long)timestampMs) == 1;
}
+ (NSString *)engineVersion {
  return [NSString stringWithUTF8String:canis_engine_version()];
}
+ (NSUInteger)hardwareTargetCount {
  return (NSUInteger)canis_hardware_target_count();
}
+ (NSString *)hardwareTargetIdAtIndex:(NSUInteger)index {
  const char *value = canis_hardware_target_id((size_t)index);
  return value ? [NSString stringWithUTF8String:value] : nil;
}
+ (NSString *)hardwareTargetNameAtIndex:(NSUInteger)index {
  const char *value = canis_hardware_target_name((size_t)index);
  return value ? [NSString stringWithUTF8String:value] : nil;
}
+ (BOOL)hardwareTargetIsPhysicalAtIndex:(NSUInteger)index {
  return canis_hardware_target_is_physical((size_t)index) == 1;
}
+ (BOOL)hardwareTargetIsQuantumCapableAtIndex:(NSUInteger)index {
  return canis_hardware_target_is_quantum_capable((size_t)index) == 1;
}
+ (NSUInteger)hardwareExecutionGateForTargetAtIndex:(NSUInteger)index
                                           enabled:(BOOL)enabled
                                endpointConfigured:(BOOL)endpointConfigured
                                   firmwareVerified:(BOOL)firmwareVerified
                                calibrationVerified:(BOOL)calibrationVerified
                                interlocksVerified:(BOOL)interlocksVerified
                                  operatorApproved:(BOOL)operatorApproved {
  return (NSUInteger)canis_hardware_target_execution_gate(
      (size_t)index, enabled, endpointConfigured, firmwareVerified,
      calibrationVerified, interlocksVerified, operatorApproved);
}
@end
