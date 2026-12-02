#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN
@interface CanisBridge : NSObject
+ (BOOL)validateObservation:(BOOL)valid timestampMilliseconds:(int64_t)timestampMs;
+ (NSString *)engineVersion;
+ (NSUInteger)hardwareTargetCount;
+ (nullable NSString *)hardwareTargetIdAtIndex:(NSUInteger)index;
+ (nullable NSString *)hardwareTargetNameAtIndex:(NSUInteger)index;
+ (BOOL)hardwareTargetIsPhysicalAtIndex:(NSUInteger)index;
+ (BOOL)hardwareTargetIsQuantumCapableAtIndex:(NSUInteger)index;
@end
NS_ASSUME_NONNULL_END
