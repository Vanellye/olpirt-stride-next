#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN
@interface CanisBridge : NSObject
+ (BOOL)validateObservation:(BOOL)valid timestampMilliseconds:(int64_t)timestampMs;
+ (NSString *)engineVersion;
@end
NS_ASSUME_NONNULL_END
