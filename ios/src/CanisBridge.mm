#import "CanisBridge.h"
#include "canis/canis_c_api.h"

@implementation CanisBridge
+ (BOOL)validateObservation:(BOOL)valid timestampMilliseconds:(int64_t)timestampMs {
  return canis_validate_observation(valid ? 1 : 0, (long long)timestampMs) == 1;
}
+ (NSString *)engineVersion {
  return [NSString stringWithUTF8String:canis_engine_version()];
}
@end
